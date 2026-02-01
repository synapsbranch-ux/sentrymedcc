from fastapi import APIRouter, Depends, Query, Path, HTTPException
from sqlmodel import Session
from uuid import UUID
from datetime import datetime
from typing import List, Optional
from starlette.requests import Request

from app.api.deps import get_db, get_current_user
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.schemas.clinical import EncounterCreate, EncounterRead, VitalSignCreate, DiagnosisCreate, EncounterUpdateSOAP, EncounterUpdate
from app.services.clinical_service import ClinicalService

router = APIRouter()

@router.get("/", response_model=List[EncounterRead])
def list_encounters(
    request: Request,
    patient_id: Optional[UUID] = None,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["encounters:view"]))
):
    service = ClinicalService(db)
    return service.list_encounters(request.state.tenant_id, patient_id, skip, limit)

@router.post("/", response_model=EncounterRead)
def start_encounter(
    request: Request,
    data: EncounterCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["encounters:create"]))
):
    service = ClinicalService(db)
    return service.create_encounter(request.state.tenant_id, data)

@router.get("/{id}", response_model=EncounterRead)
def get_encounter(
    id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["encounters:view"]))
):
    service = ClinicalService(db)
    return service.get_encounter(request.state.tenant_id, id)

@router.put("/{id}", response_model=EncounterRead)
def update_encounter(
    id: UUID,
    request: Request,
    data: EncounterUpdate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["encounters:edit"]))
):
    service = ClinicalService(db)
    return service.update_encounter(request.state.tenant_id, id, data)

@router.patch("/{id}/soap", response_model=EncounterRead)
def update_soap_notes(
    id: UUID,
    request: Request,
    data: EncounterUpdateSOAP,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["encounters:view"]))
):
    service = ClinicalService(db)
    return service.update_soap(request.state.tenant_id, id, data)

@router.post("/{id}/vitals", response_model=EncounterRead) # Return encounter to show updated vitals? Or just VitalSignRead
def add_vitals(
    id: UUID,
    request: Request,
    data: VitalSignCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["vitals:record"]))
):
    service = ClinicalService(db)
    service.add_vitals(request.state.tenant_id, id, data)
    return service.get_encounter(request.state.tenant_id, id)

@router.post("/{id}/diagnoses", response_model=EncounterRead)
def add_diagnosis(
    id: UUID,
    request: Request,
    data: DiagnosisCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["diagnoses:create"]))
):
    service = ClinicalService(db)
    service.add_diagnosis(request.state.tenant_id, id, data, current_user.id)
    return service.get_encounter(request.state.tenant_id, id)

@router.post("/{id}/close", response_model=EncounterRead)
def sign_encounter(
    id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["encounters:close"]))
):
    service = ClinicalService(db)
    return service.sign_encounter(request.state.tenant_id, id)

@router.get("/reference/icd10")
def search_icd10(
    request: Request,
    q: Optional[str] = None,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["encounters:view"]))
):
    # Static mock implementation as requested
    return [
        {"code": "J45.909", "description": "Unspecified asthma, uncomplicated"},
        {"code": "I10", "description": "Essential (primary) hypertension"},
        {"code": "E11.9", "description": "Type 2 diabetes mellitus without complications"},
        {"code": "J06.9", "description": "Acute upper respiratory infection, unspecified"},
        {"code": "M54.5", "description": "Low back pain"},
        {"code": "R05", "description": "Cough"},
        {"code": "B34.9", "description": "Viral infection, unspecified"},
        {"code": "K21.9", "description": "Gastro-esophageal reflux disease without esophagitis"},
        {"code": "F41.9", "description": "Anxiety disorder, unspecified"},
        {"code": "G44.209", "description": "Tension-type headache, unspecified, not intractable"}
    ]
