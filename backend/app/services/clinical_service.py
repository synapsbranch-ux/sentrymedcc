from uuid import UUID
from typing import List, Optional
from datetime import datetime
from sqlmodel import Session, select
from fastapi import HTTPException
from decimal import Decimal

from app.models.clinical import Encounter, VitalSign, Diagnosis, EncounterStatus, DiagnosticType, DiagnosticStatus
from app.schemas.clinical import EncounterCreate, VitalSignCreate, DiagnosisCreate, EncounterUpdateSOAP, EncounterUpdate

class ClinicalService:
    def __init__(self, session: Session):
        self.session = session

    # --- Encounters ---
    # --- Encounters ---
    def list_encounters(self, tenant_id: UUID, patient_id: Optional[UUID] = None, skip: int = 0, limit: int = 20) -> List[Encounter]:
        stmt = select(Encounter).where(Encounter.tenant_id == tenant_id)
        if patient_id:
            stmt = stmt.where(Encounter.patient_id == patient_id)
        stmt = stmt.order_by(Encounter.created_at.desc()).offset(skip).limit(limit)
        return self.session.exec(stmt).all()

    def create_encounter(self, tenant_id: UUID, data: EncounterCreate) -> Encounter:
        encounter = Encounter(
            tenant_id=tenant_id,
            patient_id=data.patient_id,
            provider_id=data.provider_id,
            appointment_id=data.appointment_id,
            encounter_type=data.encounter_type,
            chief_complaint=data.chief_complaint,
            status=EncounterStatus.IN_PROGRESS
        )
        self.session.add(encounter)
        self.session.commit()
        self.session.refresh(encounter)
        return encounter

    def update_encounter(self, tenant_id: UUID, encounter_id: UUID, data: EncounterUpdate) -> Encounter:
        enc = self.get_encounter(tenant_id, encounter_id)
        if enc.status == EncounterStatus.COMPLETED:
            raise HTTPException(status_code=400, detail="Encounter is locked")
            
        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(enc, key, value)
            
        enc.updated_at = datetime.utcnow()
        self.session.add(enc)
        self.session.commit()
        self.session.refresh(enc)
        return enc

    def get_encounter(self, tenant_id: UUID, encounter_id: UUID) -> Encounter:
        enc = self.session.exec(
            select(Encounter).where(
                Encounter.id == encounter_id, 
                Encounter.tenant_id == tenant_id
            )
        ).first()
        if not enc:
            raise HTTPException(status_code=404, detail="Encounter not found")
        return enc

    def update_soap(self, tenant_id: UUID, encounter_id: UUID, data: EncounterUpdateSOAP) -> Encounter:
        enc = self.get_encounter(tenant_id, encounter_id)
        if enc.status == EncounterStatus.COMPLETED:
            raise HTTPException(status_code=400, detail="Encounter is locked")
            
        if data.chief_complaint is not None: enc.chief_complaint = data.chief_complaint
        if data.subjective is not None: enc.subjective = data.subjective
        if data.objective is not None: enc.objective = data.objective
        if data.assessment is not None: enc.assessment = data.assessment
        if data.plan is not None: enc.plan = data.plan
        if data.billing_code is not None: enc.billing_code = data.billing_code
        
        enc.updated_at = datetime.utcnow()
        self.session.add(enc)
        self.session.commit()
        self.session.refresh(enc)
        return enc

    def sign_encounter(self, tenant_id: UUID, encounter_id: UUID) -> Encounter:
        enc = self.get_encounter(tenant_id, encounter_id)
        if enc.status == EncounterStatus.COMPLETED:
            raise HTTPException(status_code=400, detail="Encounter is already signed")
        
        enc.status = EncounterStatus.COMPLETED
        enc.ended_at = datetime.utcnow()
        self.session.add(enc)
        self.session.commit()
        self.session.refresh(enc)
        return enc

    # --- Vitals ---
    def add_vitals(self, tenant_id: UUID, encounter_id: UUID, data: VitalSignCreate) -> VitalSign:
        enc = self.get_encounter(tenant_id, encounter_id)
        if enc.status == EncounterStatus.COMPLETED:
            raise HTTPException(status_code=400, detail="Encounter is locked")
            
        # Calculate BMI
        bmi = None
        if data.weight_kg and data.height_cm and data.height_cm > 0:
            meter = Decimal(data.height_cm) / Decimal(100)
            bmi = data.weight_kg / (meter * meter)
            bmi = round(bmi, 2)

        vital = VitalSign(
            encounter_id=encounter_id,
            bp_systolic=data.bp_systolic,
            bp_diastolic=data.bp_diastolic,
            heart_rate=data.heart_rate,
            temperature_c=data.temperature_c,
            height_cm=data.height_cm,
            weight_kg=data.weight_kg,
            spo2=data.spo2,
            bmi=bmi
        )
        self.session.add(vital)
        self.session.commit()
        self.session.refresh(vital)
        return vital

    # --- Diagnosis ---
    def add_diagnosis(self, tenant_id: UUID, encounter_id: UUID, data: DiagnosisCreate, provider_id: UUID) -> Diagnosis:
        enc = self.get_encounter(tenant_id, encounter_id)
        if enc.status == EncounterStatus.COMPLETED:
            raise HTTPException(status_code=400, detail="Encounter is locked")
            
        diag = Diagnosis(
            tenant_id=tenant_id,
            encounter_id=encounter_id,
            patient_id=enc.patient_id,
            icd10_code=data.icd10_code,
            description=data.description,
            type=data.type,
            status=data.status,
            diagnosed_by_id=provider_id
        )
        self.session.add(diag)
        self.session.commit()
        self.session.refresh(diag)
        return diag
