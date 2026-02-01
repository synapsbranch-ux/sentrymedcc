from uuid import UUID
from typing import List, Optional
from datetime import datetime
from decimal import Decimal
from sqlmodel import Session, select
from fastapi import HTTPException

from app.models.pharmacy import PharmacySale, PharmacySaleItem
from app.models.inventory import Product, InventoryStock, StockMovement, MovementType
from app.schemas.pharmacy import SaleCheckout

class PharmacyService:
    def __init__(self, session: Session):
        self.session = session

    def search_products(self, tenant_id: UUID, query: str) -> List[dict]:
        # Simple search by name or SKU
        # Also compute stock level
        statement = select(Product).where(
            Product.tenant_id == tenant_id,
            (Product.name.ilike(f"%{query}%")) | (Product.sku.ilike(f"%{query}%"))
        )
        products = self.session.exec(statement).all()
        
        results = []
        for p in products:
            total_stock = sum(s.quantity for s in p.stock)
            results.append({
                "id": p.id,
                "sku": p.sku,
                "name": p.name,
                "sell_price_cents": p.sell_price_cents,
                "stock_level_total": total_stock
            })
        return results

    def process_otc_sale(self, tenant_id: UUID, user_id: UUID, data: SaleCheckout) -> PharmacySale:
        # Atomic Transaction
        # 1. Validate and Calculate
        total_amount = Decimal("0.00")
        sale_items = []
        
        # Iterate items
        for item in data.items:
            prod = self.session.get(Product, item.product_id)
            if not prod or prod.tenant_id != tenant_id:
                raise HTTPException(404, f"Product {item.product_id} not found")
            
            qty_needed = item.quantity
            if qty_needed <= 0: continue
            
            # Check Stock (FEFO) - Reuse logic similar to InventoryService or call it?
            # Inline checks here for atomicity in this transaction
            batches = self.session.exec(
                select(InventoryStock)
                .where(InventoryStock.product_id == prod.id, InventoryStock.quantity > 0)
                .order_by(InventoryStock.expiry_date.asc())
            ).all()
            
            current_stock = sum(b.quantity for b in batches)
            if current_stock < qty_needed:
                raise HTTPException(400, f"Insufficient stock for {prod.name}. Requested: {qty_needed}, Available: {current_stock}")

            # Price
            unit_price = Decimal(prod.sell_price_cents) / Decimal(100) # Convert cents to Decimal
            subtotal = unit_price * Decimal(qty_needed)
            total_amount += subtotal
            
            # Deduct Stock
            remaining = qty_needed
            for batch in batches:
                if remaining <= 0: break
                take = min(batch.quantity, remaining)
                
                batch.quantity -= take
                self.session.add(batch)
                
                # Log Movement
                move = StockMovement(
                    tenant_id=tenant_id,
                    lot_id=batch.id,
                    type=MovementType.SOLD, # New movement type "sold" (OTC) vs dispensed (RX)? Or just dispensed.
                    quantity=-take,
                    reason="OTC Sale",
                    performed_by_id=user_id,
                    reference_type="pharmacy_sale",
                    # reference_id will be set after sale flush
                )
                self.session.add(move)
                remaining -= take
            
            # Create Sale Item
            sale_item = PharmacySaleItem(
                product_id=prod.id,
                product_name=prod.name,
                quantity=qty_needed,
                unit_price=unit_price,
                subtotal=subtotal
            )
            sale_items.append(sale_item)

        # Create Sale
        sale = PharmacySale(
            tenant_id=tenant_id,
            buyer_name=data.buyer_name,
            total_amount=total_amount,
            payment_method=data.payment_method,
            sold_by_id=user_id
        )
        self.session.add(sale)
        self.session.flush() # Get ID
        
        # Link items
        for si in sale_items:
            si.sale_id = sale.id
            self.session.add(si)
        
        # Commit
        self.session.commit()
        self.session.refresh(sale)
        return sale

    def get_dispense_queue(self, tenant_id: UUID) -> List[dict]:
        """Get prescriptions that are signed but not yet dispensed."""
        from app.models.prescription import Prescription, PrescriptionStatus
        from app.models.patient import Patient
        from app.models.user import SysUser
        
        stmt = select(Prescription).where(
            Prescription.tenant_id == tenant_id,
            Prescription.status == PrescriptionStatus.SIGNED
        ).order_by(Prescription.created_at.asc())
        
        prescriptions = self.session.exec(stmt).all()
        queue = []
        
        for presc in prescriptions:
            patient = self.session.get(Patient, presc.patient_id)
            provider = self.session.get(SysUser, presc.provider_id)
            
            queue.append({
                "prescription_id": presc.id,
                "patient_id": presc.patient_id,
                "patient_name": f"{patient.first_name} {patient.last_name}" if patient else "Unknown",
                "provider_name": f"{provider.first_name} {provider.last_name}" if provider else "Unknown",
                "item_count": len(presc.items),
                "created_at": presc.created_at,
                "status": presc.status.value
            })
        
        return queue

    def get_dispensations(
        self, 
        tenant_id: UUID, 
        patient_id: Optional[UUID] = None,
        skip: int = 0,
        limit: int = 50
    ) -> List[dict]:
        """Get dispensed prescription history."""
        from app.models.prescription import Prescription, PrescriptionStatus
        from app.models.patient import Patient
        from app.models.inventory import StockMovement, MovementType
        
        stmt = select(Prescription).where(
            Prescription.tenant_id == tenant_id,
            Prescription.status == PrescriptionStatus.DISPENSED
        )
        
        if patient_id:
            stmt = stmt.where(Prescription.patient_id == patient_id)
        
        stmt = stmt.order_by(Prescription.updated_at.desc()).offset(skip).limit(limit)
        prescriptions = self.session.exec(stmt).all()
        
        records = []
        for presc in prescriptions:
            patient = self.session.get(Patient, presc.patient_id)
            
            # Get the dispensing movement to find who dispensed
            dispensed_movement = self.session.exec(
                select(StockMovement).where(
                    StockMovement.reference_type == "prescription",
                    StockMovement.reference_id == presc.id,
                    StockMovement.type == MovementType.DISPENSED
                ).limit(1)
            ).first()
            
            dispensed_by_id = dispensed_movement.performed_by_id if dispensed_movement else presc.provider_id
            dispensed_at = dispensed_movement.created_at if dispensed_movement else presc.updated_at
            
            records.append({
                "prescription_id": presc.id,
                "patient_name": f"{patient.first_name} {patient.last_name}" if patient else "Unknown",
                "dispensed_by_id": dispensed_by_id,
                "dispensed_at": dispensed_at,
                "item_count": len(presc.items),
                "notes": presc.notes
            })
        
        return records

    def get_sales_history(
        self, 
        tenant_id: UUID,
        skip: int = 0,
        limit: int = 50
    ) -> List[dict]:
        """Get OTC sales history."""
        stmt = select(PharmacySale).where(
            PharmacySale.tenant_id == tenant_id
        ).order_by(PharmacySale.sold_at.desc()).offset(skip).limit(limit)
        
        sales = self.session.exec(stmt).all()
        
        return [
            {
                "id": sale.id,
                "sold_at": sale.sold_at,
                "buyer_name": sale.buyer_name,
                "total_amount": sale.total_amount,
                "payment_method": sale.payment_method,
                "item_count": len(sale.items),
                "sold_by_id": sale.sold_by_id
            }
            for sale in sales
        ]

