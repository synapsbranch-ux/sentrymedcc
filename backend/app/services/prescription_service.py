from uuid import UUID
from typing import List, Optional
from datetime import datetime
from io import BytesIO
from sqlmodel import Session, select
from fastapi import HTTPException

from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas

from app.models.prescription import Prescription, PrescriptionItem, PrescriptionStatus
from app.models.inventory import Product
from app.schemas.prescription import PrescriptionCreate, PrescriptionItemCreate

class PrescriptionService:
    def __init__(self, session: Session):
        self.session = session

    def create_prescription(self, tenant_id: UUID, provider_id: UUID, data: PrescriptionCreate) -> Prescription:
        # Create Presc
        presc = Prescription(
            tenant_id=tenant_id,
            patient_id=data.patient_id,
            encounter_id=data.encounter_id,
            provider_id=provider_id,
            status=PrescriptionStatus.DRAFT,
            notes=data.notes
        )
        self.session.add(presc)
        self.session.flush() # Get ID
        
        # Create Items
        for item_data in data.items:
            item = PrescriptionItem(
                prescription_id=presc.id,
                drug_id=item_data.drug_id,
                drug_name=item_data.drug_name,
                dosage=item_data.dosage,
                frequency=item_data.frequency,
                duration=item_data.duration,
                quantity=item_data.quantity,
                instructions=item_data.instructions
            )
            self.session.add(item)
            
        self.session.commit()
        self.session.refresh(presc)
        return presc

    def get_prescription(self, tenant_id: UUID, prescription_id: UUID) -> Prescription:
        presc = self.session.exec(
            select(Prescription).where(
                Prescription.id == prescription_id,
                Prescription.tenant_id == tenant_id
            )
        ).first()
        if not presc:
            raise HTTPException(status_code=404, detail="Prescription not found")
        return presc

    def sign_prescription(self, tenant_id: UUID, prescription_id: UUID, user_roles: List[str]) -> Prescription:
        # Check role - User 'Doctor' usually via RBAC middleware, but service can double check if roles passed
        # Simplification: Endpoint ensures only doctors call this.
        
        presc = self.get_prescription(tenant_id, prescription_id)
        if presc.status != PrescriptionStatus.DRAFT:
            raise HTTPException(status_code=400, detail="Only DRAFT prescriptions can be signed")
            
        presc.status = PrescriptionStatus.SIGNED
        # Lock logic is implicit: Signed status prevents edits in other methods (if implemented update)
        
        self.session.add(presc)
        self.session.commit()
        self.session.refresh(presc)
        # return presc
        # Requirement: Optionnel Generate PDF. Skip for now to focus on logic integrity.
        return presc

    def list_prescriptions(
        self, 
        tenant_id: UUID, 
        patient_id: Optional[UUID] = None, 
        skip: int = 0, 
        limit: int = 20
    ) -> List[Prescription]:
        stmt = select(Prescription).where(Prescription.tenant_id == tenant_id)
        if patient_id:
            stmt = stmt.where(Prescription.patient_id == patient_id)
        stmt = stmt.order_by(Prescription.created_at.desc()).offset(skip).limit(limit)
        return self.session.exec(stmt).all()

    def add_item(
        self, 
        tenant_id: UUID, 
        prescription_id: UUID, 
        data: PrescriptionItemCreate
    ) -> PrescriptionItem:
        presc = self.get_prescription(tenant_id, prescription_id)
        if presc.status != PrescriptionStatus.DRAFT:
            raise HTTPException(status_code=400, detail="Cannot modify signed prescription")
        
        item = PrescriptionItem(
            prescription_id=prescription_id,
            drug_id=data.drug_id,
            drug_name=data.drug_name,
            dosage=data.dosage,
            frequency=data.frequency,
            duration=data.duration,
            quantity=data.quantity,
            instructions=data.instructions
        )
        self.session.add(item)
        self.session.commit()
        self.session.refresh(item)
        return item

    def remove_item(
        self, 
        tenant_id: UUID, 
        prescription_id: UUID, 
        item_id: UUID
    ) -> dict:
        presc = self.get_prescription(tenant_id, prescription_id)
        if presc.status != PrescriptionStatus.DRAFT:
            raise HTTPException(status_code=400, detail="Cannot modify signed prescription")
        
        item = self.session.get(PrescriptionItem, item_id)
        if not item or item.prescription_id != prescription_id:
            raise HTTPException(status_code=404, detail="Item not found")
        
        self.session.delete(item)
        self.session.commit()
        return {"status": "deleted", "id": str(item_id)}

    def generate_pdf(self, tenant_id: UUID, prescription_id: UUID) -> bytes:
        presc = self.get_prescription(tenant_id, prescription_id)
        
        buffer = BytesIO()
        p = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter
        
        # Header
        p.setFont("Helvetica-Bold", 16)
        p.drawString(1*inch, height - 1*inch, "PRESCRIPTION")
        
        p.setFont("Helvetica", 10)
        p.drawString(1*inch, height - 1.3*inch, f"Rx #: {str(presc.id)[:8].upper()}")
        p.drawString(1*inch, height - 1.5*inch, f"Date: {presc.created_at.strftime('%Y-%m-%d')}")
        p.drawString(1*inch, height - 1.7*inch, f"Status: {presc.status}")
        
        # Line separator
        p.line(1*inch, height - 1.9*inch, width - 1*inch, height - 1.9*inch)
        
        # Medications
        y = height - 2.3*inch
        p.setFont("Helvetica-Bold", 11)
        p.drawString(1*inch, y, "Medications:")
        y -= 0.3*inch
        
        p.setFont("Helvetica", 10)
        for i, item in enumerate(presc.items, 1):
            p.drawString(1*inch, y, f"{i}. {item.drug_name}")
            y -= 0.2*inch
            p.drawString(1.3*inch, y, f"Dosage: {item.dosage} | Frequency: {item.frequency}")
            y -= 0.2*inch
            p.drawString(1.3*inch, y, f"Duration: {item.duration} | Qty: {item.quantity}")
            if item.instructions:
                y -= 0.2*inch
                p.drawString(1.3*inch, y, f"Instructions: {item.instructions}")
            y -= 0.4*inch
        
        # Notes
        if presc.notes:
            y -= 0.2*inch
            p.setFont("Helvetica-Oblique", 10)
            p.drawString(1*inch, y, f"Notes: {presc.notes}")
        
        # Footer
        p.setFont("Helvetica", 8)
        p.drawString(1*inch, 0.5*inch, "Computer-generated prescription.")
        
        p.showPage()
        p.save()
        
        buffer.seek(0)
        return buffer.getvalue()

    def get_drug_catalog(
        self, 
        tenant_id: UUID, 
        search: Optional[str] = None
    ) -> List[Product]:
        stmt = select(Product).where(Product.tenant_id == tenant_id)
        if search:
            pattern = f"%{search}%"
            stmt = stmt.where(
                (Product.name.ilike(pattern)) |
                (Product.sku.ilike(pattern))
            )
        stmt = stmt.limit(50)
        return self.session.exec(stmt).all()
