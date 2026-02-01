from uuid import UUID
from typing import List, Optional
from datetime import datetime
from sqlmodel import Session, select, func
from fastapi import HTTPException

from app.models.inventory import Product, InventoryStock, StockMovement, MovementType
from app.models.prescription import Prescription, PrescriptionStatus
from app.schemas.inventory import StockAdjustment, ProductUpdate, StockReceive, ProductCreate

class InventoryService:
    def __init__(self, session: Session):
        self.session = session

    def adjust_stock(self, tenant_id: UUID, user_id: UUID, data: StockAdjustment) -> InventoryStock:
        # Atomic Transaction
        # Find Stock Lot
        stock_item = None
        
        if data.lot_id:
            stock_item = self.session.get(InventoryStock, data.lot_id)
            if not stock_item or stock_item.product.tenant_id != tenant_id:
                raise HTTPException(status_code=404, detail="Stock lot not found")
        elif data.batch_number:
            # Try to find existing batch for this product
            stock_item = self.session.exec(
                select(InventoryStock).where(
                    InventoryStock.product_id == data.product_id,
                    InventoryStock.batch_number == data.batch_number
                )
            ).first()
            
        # Logic: If negative delta (reduce stock), we must have stock
        if data.quantity_delta < 0:
            if not stock_item:
                 raise HTTPException(status_code=400, detail="Cannot reduce stock: Batch not found")
            if stock_item.quantity + data.quantity_delta < 0:
                 raise HTTPException(status_code=400, detail="Insufficient stock in this batch")
                 
        # If stock_item doesn't exist and we are adding stock
        if not stock_item:
            if data.quantity_delta < 0:
                 raise HTTPException(status_code=400, detail="Cannot reduce stock: Batch not found")
            # Create new Lot
            # Validate product belongs to tenant
            prod = self.session.get(Product, data.product_id)
            if not prod or prod.tenant_id != tenant_id:
                 raise HTTPException(status_code=404, detail="Product not found")
                 
            stock_item = InventoryStock(
                product_id=data.product_id,
                quantity=0,
                batch_number=data.batch_number,
                expiry_date=data.expiry_date
            )
            self.session.add(stock_item)
            self.session.flush() # Get ID
            
        # Update Qty
        stock_item.quantity += data.quantity_delta
        self.session.add(stock_item)
        
        # Log Movement
        formatted_type = MovementType.RECEIVED if data.quantity_delta > 0 else MovementType.ADJUSTED
        if data.reason.lower() == "dispense": formatted_type = MovementType.DISPENSED
            
        move = StockMovement(
            tenant_id=tenant_id,
            lot_id=stock_item.id,
            type=formatted_type,
            quantity=data.quantity_delta,
            reason=data.reason,
            performed_by_id=user_id,
            reference_type="adjustment"
        )
        self.session.add(move)
        
        # Alerting
        # Check total stock for product
        # total_stm = select(func.sum(InventoryStock.quantity)).where(InventoryStock.product_id == stock_item.product_id)
        # current_total = self.session.exec(total_stm).first() or 0
        # For simplicity, check logic after commit or assume batch level alerts? Requirement: "Si new_qty < reorder_level"
        # Usually reorder level is Per Product.
        # We need to sum up all lots to check reorder level.
        
        self.session.commit()
        self.session.refresh(stock_item)
        return stock_item

    def dispense_prescription(self, tenant_id: UUID, user_id: UUID, prescription_id: UUID):
        presc = self.session.get(Prescription, prescription_id)
        if not presc or presc.tenant_id != tenant_id:
            raise HTTPException(status_code=404, detail="Prescription not found")
            
        if presc.status != PrescriptionStatus.SIGNED:
            raise HTTPException(status_code=400, detail="Prescription must be SIGNED to dispense")
            
        # Dispense each item
        for item in presc.items:
            if not item.drug_id:
                # If no linked product, we can't deduct stock automatically.
                # Requirement: "Pour chaque PrescriptionItem, trouve le Product... Match par nom ou ID"
                # If ID is missing, try name match?
                # This is risky in auto-code. Let's assume ID is required for dispensing OR implementation finds name.
                # Let's try name match if ID missing.
                prod = self.session.exec(select(Product).where(Product.tenant_id == tenant_id, Product.name == item.drug_name)).first()
                if not prod:
                     raise HTTPException(status_code=400, detail=f"Product '{item.drug_name}' not found in inventory")
                target_prod_id = prod.id
            else:
                target_prod_id = item.drug_id

            qty_needed = item.quantity
            
            # FIFO Dispatch? Or just take from any batch with stock?
            # Requirement: "Décrémente le stock via adjust_stock"
            # We need to find batches with stock.
            batches = self.session.exec(
                select(InventoryStock)
                .where(InventoryStock.product_id == target_prod_id, InventoryStock.quantity > 0)
                .order_by(InventoryStock.expiry_date.asc()) # FEFO (First Expired First Out) usually better for drugs
            ).all()
            
            remaining = qty_needed
            for batch in batches:
                if remaining <= 0: break
                
                take = min(batch.quantity, remaining)
                
                # Call adjust_stock or internal logic?
                # adjust_stock expects a specific lot.
                # Let's call internal helper or duplicate simple logic to avoid recursive session commits if adjust_stock commits.
                # Actually adjust_stock commits. We want a single transaction for the whole prescription?
                # "Transaction Atomique" logic in adjust_stock.
                # If we call adjust_stock multiple times, if one fails, we might have partials.
                # Better to inline logic here or manage session strictly.
                
                # Let's inline strict decrement here
                batch.quantity -= take
                self.session.add(batch)
                
                # Log
                move = StockMovement(
                    tenant_id=tenant_id,
                    lot_id=batch.id,
                    type=MovementType.DISPENSED,
                    quantity=-take,
                    reason=f"Rx {presc.id}",
                    reference_type="prescription",
                    reference_id=presc.id,
                    performed_by_id=user_id
                )
                self.session.add(move)
                remaining -= take
                
            if remaining > 0:
                raise HTTPException(status_code=400, detail=f"Insufficient stock for {item.drug_name}. Short by {remaining}")
                
        presc.status = PrescriptionStatus.DISPENSED
        self.session.add(presc)
        self.session.commit()
        return {"status": "success", "message": "Prescription dispensed"}

    def get_alerts(self, tenant_id: UUID) -> List[Product]:
        # Return products where total stock < reorder level
        # Complex query: Group by product, sum qty, having sum < reorder
        # SQLModel support for having?
        # Let's try raw SQL or pure python if list small. Raw SQL better.
        
        statement = select(Product).where(Product.tenant_id == tenant_id)
        products = self.session.exec(statement).all()
        alerts = []
        for p in products:
            # Sum stock
            total = sum(s.quantity for s in p.stock)
            if total < p.reorder_level:
                # Add total to object purely for response? Or return tuple?
                # Schema ProductRead has 'stock_level_total'
                p.stock_level_total = total
                alerts.append(p)
        return alerts

    def list_products(
        self, 
        tenant_id: UUID, 
        category: Optional[str] = None, 
        search: Optional[str] = None
    ) -> List[Product]:
        stmt = select(Product).where(Product.tenant_id == tenant_id)
        if category:
            stmt = stmt.where(Product.category == category)
        if search:
            pattern = f"%{search}%"
            stmt = stmt.where(
                (Product.name.ilike(pattern)) | (Product.sku.ilike(pattern))
            )
        return self.session.exec(stmt).all()

    def get_product(self, tenant_id: UUID, product_id: UUID) -> Product:
        prod = self.session.get(Product, product_id)
        if not prod or prod.tenant_id != tenant_id:
            raise HTTPException(status_code=404, detail="Product not found")
        return prod

    def create_product(self, tenant_id: UUID, data: ProductCreate) -> Product:
        prod = Product(
            tenant_id=tenant_id,
            sku=data.sku,
            name=data.name,
            category=data.category,
            unit=data.unit,
            reorder_level=data.reorder_level,
            requires_prescription=data.requires_prescription,
            cost_price_cents=data.cost_price_cents,
            sell_price_cents=data.sell_price_cents,
            is_active=True
        )
        self.session.add(prod)
        self.session.commit()
        self.session.refresh(prod)
        return prod

    def update_product(
        self, 
        tenant_id: UUID, 
        product_id: UUID, 
        data: ProductUpdate
    ) -> Product:
        prod = self.get_product(tenant_id, product_id)
        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(prod, key, value)
        self.session.add(prod)
        self.session.commit()
        self.session.refresh(prod)
        return prod

    def get_stock_levels(self, tenant_id: UUID) -> List[dict]:
        products = self.list_products(tenant_id)
        result = []
        for p in products:
            batches = []
            total = 0
            for s in p.stock:
                total += s.quantity
                batches.append({
                    "id": str(s.id),
                    "batch_number": s.batch_number,
                    "quantity": s.quantity,
                    "expiry_date": s.expiry_date.isoformat() if s.expiry_date else None
                })
            result.append({
                "product_id": str(p.id),
                "product_name": p.name,
                "sku": p.sku,
                "total_quantity": total,
                "batches": batches
            })
        return result

    def receive_stock(
        self, 
        tenant_id: UUID, 
        user_id: UUID, 
        data: StockReceive
    ) -> InventoryStock:
        prod = self.get_product(tenant_id, data.product_id)
        
        # Create new lot
        stock = InventoryStock(
            product_id=data.product_id,
            quantity=data.quantity,
            batch_number=data.batch_number,
            expiry_date=data.expiry_date
        )
        self.session.add(stock)
        self.session.flush()
        
        # Log movement
        move = StockMovement(
            tenant_id=tenant_id,
            lot_id=stock.id,
            type=MovementType.RECEIVED,
            quantity=data.quantity,
            reason="Stock received",
            performed_by_id=user_id,
            reference_type="receive"
        )
        self.session.add(move)
        self.session.commit()
        self.session.refresh(stock)
        return stock

    def get_movements(
        self, 
        tenant_id: UUID, 
        product_id: Optional[UUID] = None, 
        limit: int = 100
    ) -> List[StockMovement]:
        stmt = select(StockMovement).where(StockMovement.tenant_id == tenant_id)
        if product_id:
            stmt = stmt.join(InventoryStock).where(InventoryStock.product_id == product_id)
        stmt = stmt.order_by(StockMovement.created_at.desc()).limit(limit)
        return self.session.exec(stmt).all()
