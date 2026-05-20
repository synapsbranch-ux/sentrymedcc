from uuid import UUID
from typing import List, Optional, Dict
from datetime import datetime
from decimal import Decimal, InvalidOperation
from sqlmodel import Session, select
from fastapi import HTTPException

from app.models.lab import (
    RefLabTest, RefLabParameter, RefLabRange,
    LabOrder, LabOrderTest, LabResult, LabResultValue,
    LabOrderStatus, ResultFlag
)
from app.models.patient import Patient, GenderEnum
from app.schemas.lab import LabOrderCreate, ResultEntry, ManualResultCreate
from io import BytesIO
import requests
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.utils import ImageReader
from app.models.tenant import Tenant
from app.services.document_service import DocumentService
from app.models.document import DocumentType
from app.core.storage import get_storage
from app.services.email_service import email_service

class LabService:
    def __init__(self, session: Session):
        self.session = session

    def _generate_order_number(self) -> str:
        ts = int(datetime.utcnow().timestamp())
        return f"ORD-{ts}"

    def create_order(self, tenant_id: UUID, ordered_by_id: UUID, data: LabOrderCreate) -> LabOrder:
        order = LabOrder(
            tenant_id=tenant_id,
            patient_id=data.patient_id,
            encounter_id=data.encounter_id,
            order_number=self._generate_order_number(),
            clinical_info=data.clinical_info,
            ordered_by_id=ordered_by_id,
            status=LabOrderStatus.ORDERED
        )
        self.session.add(order)
        self.session.flush()

        for test_id in data.test_ids:
            ot = LabOrderTest(
                order_id=order.id,
                test_id=test_id,
                status="ordered"
            )
            self.session.add(ot)
        
        self.session.commit()
        self.session.refresh(order)
        return order

    def get_order_entry_schema(self, order_test_id: UUID) -> dict:
        ot = self.session.get(LabOrderTest, order_test_id)
        if not ot: 
            raise HTTPException(404, "Order Test not found")
        
        test = self.session.get(RefLabTest, ot.test_id)
        params = []
        for p in test.parameters:
            ranges_data = []
            for r in p.ranges:
                ranges_data.append({
                    "gender": r.gender,
                    "age_min": r.age_min,
                    "age_max": r.age_max,
                    "min_value": float(r.min_value) if r.min_value else None,
                    "max_value": float(r.max_value) if r.max_value else None,
                    "panic_min": float(r.panic_min) if r.panic_min else None,
                    "panic_max": float(r.panic_max) if r.panic_max else None,
                })
            
            params.append({
                "parameter_id": str(p.id),
                "name": p.name,
                "unit": p.unit,
                "input_type": p.input_type,
                "reference_ranges": ranges_data
            })
        
        return {
            "test_name": test.name,
            "test_code": test.code,
            "category": test.category,
            "sample_type": test.sample_type_code,
            "parameters": params
        }

    def _determine_flag(self, val: Decimal, ranges: List[RefLabRange], patient_age: int, patient_gender: str) -> tuple[str, str]:
        # Return (flag, range_str)
        # Filter ranges by age and gender
        # Assuming ranges sorted or we define precedence.
        
        applicable_range = None
        for r in ranges:
            # Check gender
            if r.gender != "both" and r.gender.lower() != patient_gender.lower():
                continue
            # Check age (simple year check)
            if not (r.age_min <= patient_age <= r.age_max):
                continue
            
            applicable_range = r
            break # Found a match? Logic might need best match. Assume first match for now.
        
        if not applicable_range:
            return (ResultFlag.NORMAL, "")

        min_v = applicable_range.min_value
        max_v = applicable_range.max_value
        p_min = applicable_range.panic_min
        p_max = applicable_range.panic_max
        
        range_str = f"{min_v}-{max_v}"
        
        # Check Panic
        if p_min is not None and val < p_min:
            return (ResultFlag.PANIC_LOW, range_str)
        if p_max is not None and val > p_max:
            return (ResultFlag.PANIC_HIGH, range_str)
            
        # Check Normal
        if min_v is not None and val < min_v:
            return (ResultFlag.LOW, range_str)
        if max_v is not None and val > max_v:
            return (ResultFlag.HIGH, range_str)
            
        return (ResultFlag.NORMAL, range_str)

    def _calculate_age(self, dob) -> int:
        if not dob: return 30 # Default if unknown?
        today = datetime.utcnow().date()
        # Convert dob to date if needed
        # dob is usually date object in SQLModel
        if isinstance(dob, str):
             # parsed...
             pass
        return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))

    def enter_results(self, tenant_id: UUID, user_id: UUID, order_test_id: UUID, data: ResultEntry) -> LabResult:
        ot = self.session.get(LabOrderTest, order_test_id)
        if not ot: raise HTTPException(404, "Order Test not found")
        
        # Get Patient for age/gender
        order = ot.order
        if order.tenant_id != tenant_id: raise HTTPException(404)
        
        patient = self.session.get(Patient, order.patient_id)
        age = self._calculate_age(patient.date_of_birth)
        gender = patient.gender.value if hasattr(patient.gender, 'value') else str(patient.gender).lower()
        if gender not in ['male', 'female']: gender = 'both' # Fallback
        
        # Create Result container if not exists
        result = ot.result
        if not result:
            result = LabResult(
                tenant_id=tenant_id,
                order_test_id=order_test_id,
                status="preliminary",
                validated_by_id=None,
                validated_at=None,
                notes=data.notes
            )
            self.session.add(result)
            self.session.flush()
        else:
            # Clear old values if re-entering? Or update? "enter_results" implies submission.
            # Let's delete old values for simplicity of replacement.
            for v in result.values:
                self.session.delete(v)
            result.values = []
            result.status = "preliminary"
            result.validated_by_id = None
            result.validated_at = None
            result.notes = data.notes
            
        # Process Values
        computed_flags: List[str] = []
        for item in data.values:
            param = self.session.get(RefLabParameter, item.parameter_id)
            if not param: continue
            
            val_num = None
            try:
                val_num = Decimal(item.value)
            except:
                pass
                
            flag = ResultFlag.NORMAL
            range_str = ""
            
            if val_num is not None and param.input_type == 'numeric':
                # Determine Flag
                # Need to fetch ranges
                flag, range_str = self._determine_flag(val_num, param.ranges, age, gender)
            else:
                 flag = ResultFlag.ABNORMAL if item.value.lower() in ['positive', 'detected'] else ResultFlag.NORMAL
                 
            rv = LabResultValue(
                result_id=result.id,
                parameter_id=param.id,
                value=item.value,
                value_num=val_num,
                unit=param.unit,
                reference_range=range_str,
                flag=flag
            )
            self.session.add(rv)
            computed_flags.append(str(flag))

        if computed_flags and all(flag == ResultFlag.NORMAL for flag in computed_flags):
            result.status = "final"
            result.validated_by_id = user_id
            result.validated_at = datetime.utcnow()
            
        ot.status = "completed"
        self.session.add(result)
        self.session.add(ot)
        self.session.commit()
        self.session.refresh(result)

        if result.status == "final" and patient.email:
            email_service.send_lab_results_ready(
                patient.email,
                patient_name=f"{patient.first_name} {patient.last_name}".strip(),
                order_number=order.order_number,
            )

        return result

    def seed_lab_references(self):
        # Check if exists
        existing = self.session.exec(select(RefLabTest).where(RefLabTest.code == "CBC")).first()
        if existing: return
        
        # Create CBC
        cbc = RefLabTest(code="CBC", name="Complete Blood Count", category="Hematology")
        self.session.add(cbc)
        self.session.flush()
        
        # Params: Hemoglobin, WBC
        # Hemoglobin
        hgb = RefLabParameter(test_id=cbc.id, name="Hemoglobin", unit="g/dL", input_type="numeric")
        self.session.add(hgb)
        self.session.flush()
        
        # Ranges for Hgb
        # Male: 13.5-17.5
        r_m = RefLabRange(parameter_id=hgb.id, gender="male", min_value=13.5, max_value=17.5, panic_min=7.0, panic_max=20.0)
        # Female: 12.0-15.5
        r_f = RefLabRange(parameter_id=hgb.id, gender="female", min_value=12.0, max_value=15.5, panic_min=7.0, panic_max=20.0)
        self.session.add(r_m)
        self.session.add(r_f)
        
        # WBC
        wbc = RefLabParameter(test_id=cbc.id, name="WBC", unit="x10^9/L", input_type="numeric")
        self.session.add(wbc)
        self.session.flush()
        
        # Range Both: 4.5-11.0
        r_w = RefLabRange(parameter_id=wbc.id, gender="both", min_value=4.5, max_value=11.0, panic_min=1.0, panic_max=50.0)
        self.session.add(r_w)
        
        self.session.commit()

    def list_orders(
        self, 
        tenant_id: UUID, 
        patient_id: Optional[UUID] = None, 
        status: Optional[str] = None
    ) -> List[LabOrder]:
        stmt = select(LabOrder).where(LabOrder.tenant_id == tenant_id)
        if patient_id:
            stmt = stmt.where(LabOrder.patient_id == patient_id)
        if status:
            stmt = stmt.where(LabOrder.status == status)
        stmt = stmt.order_by(LabOrder.ordered_at.desc())
        return self.session.exec(stmt).all()

    def get_order(self, tenant_id: UUID, order_id: UUID) -> LabOrder:
        order = self.session.get(LabOrder, order_id)
        if not order or order.tenant_id != tenant_id:
            raise HTTPException(status_code=404, detail="Lab order not found")
        return order

    def collect_sample(
        self, 
        tenant_id: UUID, 
        user_id: UUID, 
        order_id: UUID
    ) -> LabOrder:
        order = self.get_order(tenant_id, order_id)
        if order.status != LabOrderStatus.ORDERED:
            raise HTTPException(status_code=400, detail="Order must be in ORDERED status")
        order.status = LabOrderStatus.COLLECTED
        order.collected_at = datetime.utcnow()
        order.collected_by_id = user_id
        self.session.add(order)
        self.session.commit()
        self.session.refresh(order)
        return order

    def validate_results(
        self, 
        tenant_id: UUID, 
        user_id: UUID, 
        order_test_id: UUID
    ) -> LabResult:
        ot = self.session.get(LabOrderTest, order_test_id)
        if not ot:
            raise HTTPException(status_code=404, detail="Order test not found")
        order = ot.order
        if order.tenant_id != tenant_id:
            raise HTTPException(status_code=404)
        if not ot.result:
            raise HTTPException(status_code=400, detail="No results to validate")
        ot.result.validated_by_id = user_id
        ot.result.validated_at = datetime.utcnow()
        ot.result.status = "final"
        self.session.add(ot.result)
        self.session.commit()
        self.session.refresh(ot.result)

        patient = self.session.get(Patient, order.patient_id)
        if patient and patient.email:
            email_service.send_lab_results_ready(
                patient.email,
                patient_name=f"{patient.first_name} {patient.last_name}".strip(),
                order_number=order.order_number,
            )

        return ot.result

    def create_manual_result(
        self, 
        tenant_id: UUID, 
        user_id: UUID, 
        data: "ManualResultCreate"
    ) -> LabResult:
        """Create lab result without order workflow (external/manual entry)."""
        # Verify patient exists
        patient = self.session.get(Patient, data.patient_id)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")
        
        # Create a lightweight order for tracking
        order = LabOrder(
            tenant_id=tenant_id,
            patient_id=data.patient_id,
            order_number=f"MAN-{self._generate_order_number()}",
            status=LabOrderStatus.VERIFIED,
            clinical_info=f"Manual entry: {data.external_lab or 'Internal'}",
            ordered_by_id=user_id
        )
        self.session.add(order)
        self.session.flush()
        
        # Create order test link
        ot = LabOrderTest(
            order_id=order.id,
            test_id=data.test_id,
            status="completed"
        )
        self.session.add(ot)
        self.session.flush()
        
        # Create result with values
        result = LabResult(
            tenant_id=tenant_id,
            order_test_id=ot.id,
            status="final",
            validated_by_id=user_id,
            validated_at=data.performed_at or datetime.utcnow(),
            notes=data.notes
        )
        self.session.add(result)
        self.session.flush()
        
        # Process values with flagging
        age = self._calculate_age(patient.date_of_birth)
        gender = patient.gender.value if hasattr(patient.gender, 'value') else str(patient.gender).lower()
        
        for item in data.values:
            param = self.session.get(RefLabParameter, item.parameter_id)
            if not param:
                continue
            
            val_num = None
            try:
                val_num = Decimal(item.value)
            except:
                pass
            
            flag = ResultFlag.NORMAL
            range_str = ""
            
            if val_num is not None and param.input_type == 'numeric':
                flag, range_str = self._determine_flag(val_num, param.ranges, age, gender)
            
            rv = LabResultValue(
                result_id=result.id,
                parameter_id=param.id,
                value=item.value,
                value_num=val_num,
                unit=param.unit,
                reference_range=range_str,
                flag=flag
            )
            self.session.add(rv)
        
        self.session.commit()
        self.session.refresh(result)
        return result

    def _get_tenant_branding(self, tenant_id: UUID) -> dict:
        """Get tenant branding settings for PDF."""
        tenant = self.session.get(Tenant, tenant_id)
        if tenant and tenant.settings:
            return tenant.settings.get("branding", {})
        return {}

    def _draw_pdf_header(self, p, width, height, tenant_id: UUID):
        """Draw branded header on PDF."""
        branding = self._get_tenant_branding(tenant_id)
        
        y = height - 0.5*inch
        
        # Logo (if available)
        logo_url = branding.get("logo_url")
        if logo_url:
            try:
                response = requests.get(logo_url, timeout=5)
                if response.status_code == 200:
                    logo = ImageReader(BytesIO(response.content))
                    p.drawImage(logo, 0.5*inch, y - 0.4*inch, width=0.8*inch, height=0.8*inch, preserveAspectRatio=True)
            except:
                pass  # Skip logo on error
        
        # Hospital name
        header_text = branding.get("header_text", "Medical Laboratory")
        p.setFont("Helvetica-Bold", 14)
        p.drawString(1.5*inch, y, header_text)
        
        # Address/contact if available
        address = branding.get("address", "")
        if address:
            p.setFont("Helvetica", 9)
            p.drawString(1.5*inch, y - 0.2*inch, address)
        
        return y - 0.8*inch

    def generate_patient_lab_pdf(
        self, 
        tenant_id: UUID, 
        patient_id: UUID,
        result_ids: Optional[List[UUID]] = None,
        user_id: UUID = None
    ) -> bytes:
        """Generate PDF with tenant branding. Optionally filter by result_ids. Saves to document service."""
        patient = self.session.get(Patient, patient_id)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")
        
        # Get results
        if result_ids:
            results = self.session.exec(
                select(LabResult).where(
                    LabResult.tenant_id == tenant_id,
                    LabResult.id.in_(result_ids)
                )
            ).all()
        else:
            orders = self.list_orders(tenant_id, patient_id=patient_id)
            results = []
            for order in orders:
                for ot in order.order_tests:
                    if ot.result:
                        results.append(ot.result)
        
        buffer = BytesIO()
        p = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter
        
        y = self._draw_pdf_header(p, width, height, tenant_id)
        
        p.setFont("Helvetica-Bold", 16)
        p.drawCentredString(width/2, y, "LABORATORY REPORT")
        y -= 0.4*inch
        
        p.setFont("Helvetica", 10)
        patient_name = f"{patient.first_name} {patient.last_name}"
        p.drawString(1*inch, y, f"Patient: {patient_name}")
        p.drawString(4*inch, y, f"DOB: {patient.date_of_birth}")
        y -= 0.2*inch
        p.drawString(1*inch, y, f"Gender: {patient.gender}")
        y -= 0.3*inch
        
        p.line(0.5*inch, y, width - 0.5*inch, y)
        y -= 0.4*inch
        
        for result in results:
            if y < 2*inch:
                p.showPage()
                y = self._draw_pdf_header(p, width, height, tenant_id)
                y -= 0.5*inch
            
            ot = result.order_test
            test = self.session.get(RefLabTest, ot.test_id)
            order = ot.order
            
            p.setFont("Helvetica-Bold", 11)
            p.drawString(1*inch, y, f"{test.name} ({test.code})")
            y -= 0.2*inch
            p.setFont("Helvetica", 9)
            p.drawString(1*inch, y, f"Date: {order.ordered_at.strftime('%Y-%m-%d')}  |  Order#: {order.order_number}")
            y -= 0.3*inch
            
            p.setFont("Helvetica-Bold", 9)
            p.drawString(1*inch, y, "Parameter")
            p.drawString(3.2*inch, y, "Result")
            p.drawString(4.2*inch, y, "Unit")
            p.drawString(5*inch, y, "Reference")
            p.drawString(6.3*inch, y, "Flag")
            y -= 0.2*inch
            
            p.setFont("Helvetica", 9)
            for rv in result.values:
                param = self.session.get(RefLabParameter, rv.parameter_id)
                flag_text = rv.flag.upper() if rv.flag and rv.flag != "normal" else ""
                
                p.drawString(1*inch, y, param.name[:20])
                p.drawString(3.2*inch, y, str(rv.value))
                p.drawString(4.2*inch, y, rv.unit or "")
                p.drawString(5*inch, y, rv.reference_range or "")
                
                if flag_text in ["HIGH", "LOW"]:
                    p.setFillColorRGB(1, 0.6, 0)
                elif "PANIC" in flag_text:
                    p.setFillColorRGB(1, 0, 0)
                p.drawString(6.3*inch, y, flag_text)
                p.setFillColorRGB(0, 0, 0)
                
                y -= 0.2*inch
            
            y -= 0.4*inch
        
        p.setFont("Helvetica", 8)
        p.drawString(0.5*inch, 0.5*inch, f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}")
        p.drawRightString(width - 0.5*inch, 0.5*inch, "Confidential Medical Record")
        
        p.showPage()
        p.save()
        
        pdf_bytes = buffer.getvalue()
        
        if user_id:
            try:
                doc_service = DocumentService(self.session, get_storage())
                doc_service.save_document(
                    tenant_id=tenant_id,
                    document_type=DocumentType.LAB_HISTORY,
                    reference_id=patient_id, 
                    reference_type="patient",
                    content=pdf_bytes,
                    title=f"Lab History - {patient_name}",
                    generated_by_id=user_id,
                    patient_id=patient_id
                )
            except Exception as e:
                pass
        
        return pdf_bytes
