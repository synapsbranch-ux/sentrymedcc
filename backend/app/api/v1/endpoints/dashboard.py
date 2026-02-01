from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select, func
from datetime import datetime, date
from app.api.deps import get_db, get_current_active_user
from app.core.middleware import PermissionGuard
from app.schemas.dashboard import DashboardStats
from app.models.user import SysUser, Role
from app.models.tenant import UserInstitution, Institution
from app.models.patient import Patient
from app.models.appointment import Appointment
from starlette.requests import Request

router = APIRouter()

@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["dashboard:access"]))
):
    """
    Get statistics for the Tenant Admin Dashboard.
    Context is derived from PermissionGuard (request.state.tenant_id).
    """
    tenant_id = request.state.tenant_id
    if not tenant_id:
         # Fallback if PermissionGuard didn't populate it (shouldn't happen with correct middleware setup)
         # Or if super admin viewing specific tenant? For now assume tenant context.
         raise HTTPException(status_code=400, detail="Tenant context missing")

    # Helper query base
    # Join SysUser -> UserInstitution -> Institution
    # Filter by Institution.tenant_id
    base_query = (
        select(func.count(SysUser.id))
        .join(UserInstitution, SysUser.id == UserInstitution.user_id)
        .join(Institution, UserInstitution.institution_id == Institution.id)
        .where(Institution.tenant_id == tenant_id)
    )

    # 1. Total Staff
    total_staff = db.exec(base_query).one() or 0

    # 2. Active Doctors
    active_doctors = db.exec(
        base_query
        .join(Role, SysUser.role_id == Role.id)
        .where(Role.code == "DOCTOR")
        .where(SysUser.is_active == True)
    ).one() or 0
    
    # 3. Active Nurses
    active_nurses = db.exec(
        base_query
        .join(Role, SysUser.role_id == Role.id)
        .where(Role.code == "NURSE")
        .where(SysUser.is_active == True)
    ).one() or 0

    # 4. Total Patients (Real count)
    total_patients = db.exec(
        select(func.count(Patient.id)).where(
            Patient.tenant_id == tenant_id,
            Patient.is_active == True
        )
    ).one() or 0
    
    # 5. Today's Appointments (Real count)
    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end = datetime.combine(date.today(), datetime.max.time())
    total_appointments = db.exec(
        select(func.count(Appointment.id)).where(
            Appointment.tenant_id == tenant_id,
            Appointment.scheduled_at >= today_start,
            Appointment.scheduled_at <= today_end
        )
    ).one() or 0

    return DashboardStats(
        total_staff=total_staff,
        active_doctors=active_doctors,
        active_nurses=active_nurses,
        total_patients=total_patients,
        total_appointments=total_appointments
    )

