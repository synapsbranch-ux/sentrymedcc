from uuid import UUID
from typing import List, Optional
from datetime import datetime
from decimal import Decimal
from io import BytesIO
from sqlmodel import Session, select
from fastapi import HTTPException

from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas

from app.models.billing import Invoice, InvoiceItem, Payment, InvoiceStatus
from app.models.patient import Patient
from app.schemas.billing import InvoiceCreate, PaymentCreate
from app.services.email_service import email_service

class BillingService:
    def __init__(self, session: Session):
        self.session = session

    def _generate_invoice_number(self, tenant_id: UUID) -> str:
        # Simple generation strategy for now: INV-{YYYYMMDD}-{Random/Seq}
        # Or better: select count for tenant + 1
        # To avoid concurrency issues on number generation without locking, UUID part or timestamp is safer.
        # Requirement: "Invoice Number". Let's use INV-{timestamp_int}
        ts = int(datetime.utcnow().timestamp())
        return f"INV-{ts}"

    def create_invoice(self, tenant_id: UUID, created_by_id: UUID, data: InvoiceCreate) -> Invoice:
        # Calc totals
        total_amount = Decimal("0.00")
        items_db = []
        
        # Determine Invoice Number first?
        inv_num = self._generate_invoice_number(tenant_id)
        
        invoice = Invoice(
            tenant_id=tenant_id,
            patient_id=data.patient_id,
            encounter_id=data.encounter_id,
            invoice_number=inv_num,
            status=InvoiceStatus.DRAFT,
            created_by_id=created_by_id,
            due_date=data.due_date,
            total_amount=Decimal("0.00"),
            paid_amount=Decimal("0.00"),
            balance_due=Decimal("0.00")
        )
        self.session.add(invoice)
        self.session.flush()

        for item_data in data.items:
            line_total = item_data.unit_price * item_data.quantity
            total_amount += line_total
            
            item = InvoiceItem(
                invoice_id=invoice.id,
                service_code=item_data.service_code,
                description=item_data.description,
                quantity=item_data.quantity,
                unit_price=item_data.unit_price,
                total=line_total
            )
            self.session.add(item)
            
        invoice.total_amount = total_amount
        invoice.balance_due = total_amount # Initially balance is total
        
        self.session.add(invoice)
        self.session.commit()
        self.session.refresh(invoice)
        return invoice

    def get_invoice(self, tenant_id: UUID, invoice_id: UUID) -> Invoice:
        inv = self.session.exec(
            select(Invoice).where(Invoice.id == invoice_id, Invoice.tenant_id == tenant_id)
        ).first()
        if not inv:
             raise HTTPException(status_code=404, detail="Invoice not found")
        return inv

    def record_payment(self, tenant_id: UUID, user_id: UUID, invoice_id: UUID, data: PaymentCreate) -> Invoice:
        # Transactional
        # "Validation : Interdire le paiement si Invoice est VOID ou si le montant dépasse le reste à payer."
        
        inv = self.get_invoice(tenant_id, invoice_id)
        
        if inv.status == InvoiceStatus.VOID or inv.status == InvoiceStatus.CANCELLED:
             raise HTTPException(status_code=400, detail="Cannot pay a VOID/CANCELLED invoice")
             
        if data.amount <= Decimal("0.00"):
             raise HTTPException(status_code=400, detail="Payment amount must be positive")
             
        if data.amount > inv.balance_due:
             raise HTTPException(status_code=400, detail=f"Payment amount {data.amount} exceeds balance due {inv.balance_due}")
             
        # Create Payment
        payment = Payment(
            invoice_id=inv.id,
            amount=data.amount,
            method=data.method,
            transaction_ref=data.transaction_ref,
            notes=data.notes,
            recorded_by_id=user_id
        )
        self.session.add(payment)
        
        # Update Invoice
        inv.paid_amount += data.amount
        inv.balance_due = inv.total_amount - inv.paid_amount
        
        if inv.balance_due <= Decimal("0.00"):
            inv.status = InvoiceStatus.PAID
            inv.balance_due = Decimal("0.00") # Ensure no negative floating point dust
        else:
            inv.status = InvoiceStatus.PARTIAL
            
        self.session.add(inv)
        self.session.commit()
        self.session.refresh(inv)
        return inv

    def generate_pdf(self, tenant_id: UUID, invoice_id: UUID) -> bytes:
        inv = self.get_invoice(tenant_id, invoice_id)
        
        buffer = BytesIO()
        p = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter
        
        # Header
        p.setFont("Helvetica-Bold", 18)
        p.drawString(1*inch, height - 1*inch, "INVOICE")
        
        p.setFont("Helvetica", 10)
        p.drawString(1*inch, height - 1.4*inch, f"Invoice #: {inv.invoice_number}")
        p.drawString(1*inch, height - 1.6*inch, f"Date: {inv.created_at.strftime('%Y-%m-%d')}")
        p.drawString(1*inch, height - 1.8*inch, f"Status: {inv.status.upper()}")
        if inv.due_date:
            p.drawString(4*inch, height - 1.6*inch, f"Due: {inv.due_date.strftime('%Y-%m-%d')}")
        
        # Line separator
        p.line(1*inch, height - 2*inch, width - 1*inch, height - 2*inch)
        
        # Table Header
        y = height - 2.4*inch
        p.setFont("Helvetica-Bold", 10)
        p.drawString(1*inch, y, "Description")
        p.drawString(4.5*inch, y, "Qty")
        p.drawString(5.2*inch, y, "Unit Price")
        p.drawString(6.2*inch, y, "Total")
        
        # Items
        y -= 0.3*inch
        p.setFont("Helvetica", 10)
        for item in inv.items:
            p.drawString(1*inch, y, item.description[:40])
            p.drawString(4.5*inch, y, str(item.quantity))
            p.drawString(5.2*inch, y, f"${item.unit_price:.2f}")
            p.drawString(6.2*inch, y, f"${item.total:.2f}")
            y -= 0.25*inch
        
        # Totals
        y -= 0.3*inch
        p.line(5*inch, y + 0.1*inch, width - 1*inch, y + 0.1*inch)
        y -= 0.3*inch
        p.setFont("Helvetica-Bold", 11)
        p.drawString(5*inch, y, f"TOTAL: ${inv.total_amount:.2f}")
        y -= 0.25*inch
        p.setFont("Helvetica", 10)
        p.drawString(5*inch, y, f"Paid: ${inv.paid_amount:.2f}")
        y -= 0.25*inch
        p.setFont("Helvetica-Bold", 11)
        p.drawString(5*inch, y, f"BALANCE DUE: ${inv.balance_due:.2f}")
        
        # Footer
        p.setFont("Helvetica", 8)
        p.drawString(1*inch, 0.5*inch, "Thank you for your payment.")
        
        p.showPage()
        p.save()
        
        buffer.seek(0)
        return buffer.getvalue()

    def list_invoices(
        self, 
        tenant_id: UUID, 
        patient_id: Optional[UUID] = None, 
        status: Optional[str] = None
    ) -> List[Invoice]:
        stmt = select(Invoice).where(Invoice.tenant_id == tenant_id)
        if patient_id:
            stmt = stmt.where(Invoice.patient_id == patient_id)
        if status:
            stmt = stmt.where(Invoice.status == status)
        stmt = stmt.order_by(Invoice.created_at.desc())
        return self.session.exec(stmt).all()

    def issue_invoice(self, tenant_id: UUID, invoice_id: UUID) -> Invoice:
        inv = self.get_invoice(tenant_id, invoice_id)
        if inv.status != InvoiceStatus.DRAFT:
            raise HTTPException(status_code=400, detail="Only DRAFT invoices can be issued")
        inv.status = InvoiceStatus.ISSUED
        inv.issued_at = datetime.utcnow()
        self.session.add(inv)
        self.session.commit()
        self.session.refresh(inv)

        patient = self.session.get(Patient, inv.patient_id)
        if patient and patient.email:
            email_service.send_invoice_due(
                patient.email,
                patient_name=f"{patient.first_name} {patient.last_name}".strip(),
                invoice_number=inv.invoice_number,
                due_date=inv.due_date.strftime("%Y-%m-%d") if inv.due_date else "a confirmer",
                amount=f"{inv.balance_due:.2f}",
            )

        return inv

    def void_invoice(self, tenant_id: UUID, invoice_id: UUID) -> Invoice:
        inv = self.get_invoice(tenant_id, invoice_id)
        if inv.status == InvoiceStatus.PAID:
            raise HTTPException(status_code=400, detail="Cannot void a PAID invoice")
        inv.status = InvoiceStatus.CANCELLED
        self.session.add(inv)
        self.session.commit()
        self.session.refresh(inv)
        return inv

    def get_payments(self, tenant_id: UUID, invoice_id: UUID) -> List[Payment]:
        inv = self.get_invoice(tenant_id, invoice_id)
        return inv.payments

    def list_payments(self, tenant_id: UUID, patient_id: Optional[UUID] = None, limit: int = 50) -> List[Payment]:
        stmt = (
            select(Payment)
            .join(Invoice, Payment.invoice_id == Invoice.id)
            .where(Invoice.tenant_id == tenant_id)
        )
        if patient_id:
            stmt = stmt.where(Invoice.patient_id == patient_id)
        stmt = stmt.order_by(Payment.recorded_at.desc()).limit(limit)
        return self.session.exec(stmt).all()
