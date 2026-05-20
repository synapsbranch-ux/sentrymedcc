from fastapi import APIRouter, Depends, Query, Path, HTTPException
from sqlmodel import Session
from uuid import UUID
from datetime import datetime, timedelta
from typing import List, Optional
from starlette.requests import Request

from app.api.deps import get_db, get_current_user
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.schemas.appointment import AppointmentCreate, AppointmentRead, CheckInRequest, AppointmentUpdate
from app.services.appointment_service import AppointmentService

router = APIRouter()

@router.get("/", response_model=List[AppointmentRead])
def list_appointments(
    request: Request,
    start_date: datetime,
    end_date: datetime,
    staff_id: Optional[UUID] = None,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["appointments:list"]))
):
    # RBAC logic: Filter for doctors unless admin/receptionist?
    # Spec: "Admin/Receptionist peut voir tout le monde, Doctor voit seulement les siens par défaut ou via GET /my"
    # Implementing flexible filter here:
    target_staff_id = staff_id
    
    # If user is a Doctor and tries to see others? 
    # For now, simplistic approach: pass staff_id if provided.
    # Tenant isolation handled in service.
    
    service = AppointmentService(db)
    return service.list_appointments(request.state.tenant_id, start_date, end_date, target_staff_id)

@router.post("/", response_model=AppointmentRead)
def create_appointment(
    request: Request,
    data: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["appointments:create"]))
):
    service = AppointmentService(db)
    return service.create_appointment(request.state.tenant_id, data)


@router.get("/my", response_model=List[AppointmentRead])
def list_my_appointments(
    request: Request,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["appointments:list"]))
):
    now = datetime.utcnow()
    effective_start = start_date or now.replace(hour=0, minute=0, second=0, microsecond=0)
    effective_end = end_date or (effective_start + timedelta(days=1))

    service = AppointmentService(db)
    return service.list_appointments(
        request.state.tenant_id,
        effective_start,
        effective_end,
        current_user.id,
    )

@router.post("/{id}/checkin", response_model=AppointmentRead)
def check_in_appointment(
    id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["appointments:checkin"]))
):
    service = AppointmentService(db)
    return service.check_in(request.state.tenant_id, id)

@router.get("/{id}", response_model=AppointmentRead)
def get_appointment(
    id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["appointments:view"]))
):
    service = AppointmentService(db)
    return service.get_appointment(request.state.tenant_id, id)

@router.put("/{id}", response_model=AppointmentRead)
def update_appointment(
    id: UUID,
    request: Request,
    data: AppointmentUpdate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["appointments:edit"]))
):
    service = AppointmentService(db)
    return service.update_appointment(request.state.tenant_id, id, data)

@router.post("/{id}/cancel", response_model=AppointmentRead)
def cancel_appointment(
    id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["appointments:cancel"]))
):
    service = AppointmentService(db)
    return service.cancel_appointment(request.state.tenant_id, id)
