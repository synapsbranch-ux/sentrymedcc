from uuid import UUID
from typing import List, Optional, BinaryIO
from datetime import datetime, date
from sqlalchemy.orm import selectinload
from sqlmodel import Session, select, func
from fastapi import HTTPException, UploadFile
import boto3

from app.core.config import settings
from app.models.patient import Patient, MedicalHistory, Allergy, PatientDocument
from app.schemas.patient import PatientCreate, HistoryCreate, AllergyCreate, PatientUpdate, HistoryUpdate, AllergyUpdate

class PatientService:
    def __init__(self, session: Session):
        self.session = session

    def create_patient(self, tenant_id: UUID, data: PatientCreate) -> Patient:
        # 1. Duplicate Check
        statement = select(Patient).where(
            Patient.tenant_id == tenant_id,
            Patient.first_name == data.first_name,
            Patient.last_name == data.last_name,
            Patient.date_of_birth == data.date_of_birth
        )
        existing = self.session.exec(statement).first()
        if existing:
            raise HTTPException(
                status_code=409, 
                detail=f"Patient {data.first_name} {data.last_name} already exists in this tenant."
            )

        # 2. MRN Generation
        mrn = data.mrn
        if not mrn:
            count_stmt = select(func.count(Patient.id)).where(Patient.tenant_id == tenant_id)
            count = self.session.exec(count_stmt).one()
            seq = count + 1
            current_year = date.today().year
            mrn = f"P-{current_year}-{seq:06d}"

        # 3. Create Record
        patient_data = data.model_dump()
        patient_data["mrn"] = mrn
        
        patient = Patient(**patient_data, tenant_id=tenant_id)
        self.session.add(patient)
        self.session.commit()
        self.session.refresh(patient)
        return patient

    def get_patient_full(self, tenant_id: UUID, patient_id: UUID) -> Patient:
        statement = select(Patient).options(
            selectinload(Patient.medical_history),
            selectinload(Patient.allergies),
            selectinload(Patient.documents)
        ).where(
            Patient.id == patient_id,
            Patient.tenant_id == tenant_id
        )
        patient = self.session.exec(statement).first()
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")
        return patient
    
    def list_patients(self, tenant_id: UUID, skip: int = 0, limit: int = 20, query: Optional[str] = None) -> List[Patient]:
        statement = select(Patient).where(Patient.tenant_id == tenant_id)
        
        if query:
            search = f"%{query}%"
            statement = statement.where(
                (Patient.last_name.ilike(search)) |
                (Patient.first_name.ilike(search)) |
                (Patient.mrn.ilike(search))
            )
            
        statement = statement.offset(skip).limit(limit).order_by(Patient.created_at.desc())
        return self.session.exec(statement).all()

    def add_history(self, tenant_id: UUID, patient_id: UUID, raw_data: HistoryCreate, author_id: UUID) -> MedicalHistory:
        history = MedicalHistory(
            **raw_data.model_dump(),
            patient_id=patient_id,
            tenant_id=tenant_id,
            recorded_by_id=author_id
        )
        self.session.add(history)
        self.session.commit()
        self.session.refresh(history)
        return history

    def add_allergy(self, tenant_id: UUID, patient_id: UUID, raw_data: AllergyCreate, author_id: UUID) -> Allergy:
        allergy = Allergy(
            **raw_data.model_dump(),
            patient_id=patient_id,
            tenant_id=tenant_id,
            recorded_by_id=author_id
        )
        self.session.add(allergy)
        self.session.commit()
        self.session.refresh(allergy)
        return allergy

    def upload_document(self, tenant_id: UUID, patient_id: UUID, title: str, file: UploadFile, uploader_id: UUID) -> PatientDocument:
        s3_client = boto3.client(
            's3',
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.COGNITO_REGION
        )
        
        bucket_name = settings.S3_BUCKET_NAME
        file_ext = file.filename.split('.')[-1] if '.' in file.filename else "bin"
        key = f"tenants/{tenant_id}/patients/{patient_id}/{uuid4()}.{file_ext}"

        s3_client.upload_fileobj(file.file, bucket_name, key, ExtraArgs={'ContentType': file.content_type})

        doc = PatientDocument(
            patient_id=patient_id,
            title=title,
            file_type=file.content_type[:5], # simplified
            s3_key=key,
            uploaded_by=uploader_id
        )
        self.session.add(doc)
        self.session.commit()
        self.session.refresh(doc)
        return doc

    def update_patient(self, tenant_id: UUID, patient_id: UUID, data: PatientUpdate) -> Patient:
        patient = self.get_patient_full(tenant_id, patient_id)
        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(patient, key, value)
        patient.updated_at = datetime.utcnow()
        self.session.add(patient)
        self.session.commit()
        self.session.refresh(patient)
        return patient

    def soft_delete_patient(self, tenant_id: UUID, patient_id: UUID) -> dict:
        patient = self.get_patient_full(tenant_id, patient_id)
        patient.is_deleted = True
        patient.updated_at = datetime.utcnow()
        self.session.add(patient)
        self.session.commit()
        return {"status": "deleted", "id": str(patient_id)}

    def update_history(self, tenant_id: UUID, patient_id: UUID, history_id: UUID, data: HistoryUpdate) -> MedicalHistory:
        history = self.session.exec(
            select(MedicalHistory).where(
                MedicalHistory.id == history_id,
                MedicalHistory.patient_id == patient_id,
                MedicalHistory.tenant_id == tenant_id
            )
        ).first()
        if not history:
            raise HTTPException(status_code=404, detail="History record not found")
        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(history, key, value)
        self.session.add(history)
        self.session.commit()
        self.session.refresh(history)
        return history

    def list_allergies(self, tenant_id: UUID, patient_id: UUID) -> List[Allergy]:
        return self.session.exec(
            select(Allergy).where(
                Allergy.patient_id == patient_id,
                Allergy.tenant_id == tenant_id
            )
        ).all()

    def update_allergy(self, tenant_id: UUID, patient_id: UUID, allergy_id: UUID, data: AllergyUpdate) -> Allergy:
        allergy = self.session.exec(
            select(Allergy).where(
                Allergy.id == allergy_id,
                Allergy.patient_id == patient_id,
                Allergy.tenant_id == tenant_id
            )
        ).first()
        if not allergy:
            raise HTTPException(status_code=404, detail="Allergy not found")
        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(allergy, key, value)
        self.session.add(allergy)
        self.session.commit()
        self.session.refresh(allergy)
        return allergy

    def delete_allergy(self, tenant_id: UUID, patient_id: UUID, allergy_id: UUID) -> dict:
        allergy = self.session.exec(
            select(Allergy).where(
                Allergy.id == allergy_id,
                Allergy.patient_id == patient_id,
                Allergy.tenant_id == tenant_id
            )
        ).first()
        if not allergy:
            raise HTTPException(status_code=404, detail="Allergy not found")
        self.session.delete(allergy)
        self.session.commit()
        return {"status": "deleted", "id": str(allergy_id)}

    def list_documents(self, tenant_id: UUID, patient_id: UUID) -> List[PatientDocument]:
        return self.session.exec(
            select(PatientDocument).where(PatientDocument.patient_id == patient_id)
        ).all()

    def get_document(self, tenant_id: UUID, patient_id: UUID, document_id: UUID) -> PatientDocument:
        doc = self.session.exec(
            select(PatientDocument).where(
                PatientDocument.id == document_id,
                PatientDocument.patient_id == patient_id
            )
        ).first()
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        return doc

    def delete_document(self, tenant_id: UUID, patient_id: UUID, document_id: UUID) -> dict:
        doc = self.get_document(tenant_id, patient_id, document_id)
        s3_client = boto3.client(
            's3',
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.COGNITO_REGION
        )
        try:
            s3_client.delete_object(Bucket=settings.S3_BUCKET_NAME, Key=doc.s3_key)
        except Exception:
            pass
        self.session.delete(doc)
        self.session.commit()
        return {"status": "deleted", "id": str(document_id)}

    def generate_presigned_url(self, s3_key: str) -> str:
        s3_client = boto3.client('s3', aws_access_key_id=settings.AWS_ACCESS_KEY_ID, aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY, region_name=settings.COGNITO_REGION)
        try:
            return s3_client.generate_presigned_url('get_object', Params={'Bucket': settings.S3_BUCKET_NAME, 'Key': s3_key}, ExpiresIn=3600)
        except:
            return ""
