from uuid import UUID
from typing import List, Optional
from datetime import datetime, timedelta
from sqlmodel import Session, select, or_, and_
from fastapi import HTTPException

from app.models.appointment import Appointment, AppointmentStatus
from app.models.patient import Patient
from app.models.user import SysUser
from app.schemas.appointment import AppointmentCreate, AppointmentUpdate
from app.services.email_service import email_service

class AppointmentService:
    def __init__(self, session: Session):
        self.session = session

    def create_appointment(self, tenant_id: UUID, data: AppointmentCreate) -> Appointment:
        # 1. Anti-Overbooking Check
        # Conflict: (Existing.start < Request.end) AND (Existing.end > Request.start)
        # DB has scheduled_at (start) and duration_minutes.
        # So Existing.end = scheduled_at + duration
        
        # We need to compute overlap. 
        # Since calculating duration in SQL might be database specific or complex in pure SQLModel,
        # we can fetch candidate appointments in the time window +/- max duration and filter in python,
        # OR use SQL arithmetic. PostgreSQL supports interval addition.
        
        req_start = data.start_time
        req_end = data.end_time
        
        # Overlapping logic:
        # Existing starts before Request ends AND Existing ends after Request starts
        
        # Le's verify provider availability
        # We'll rely on python check for precise time handling to be safe with timezones/durations
        # Fetch provider's appointments for that day
        day_start = req_start.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        stm = select(Appointment).where(
            Appointment.tenant_id == tenant_id,
            Appointment.provider_id == data.provider_id,
            Appointment.status != AppointmentStatus.CANCELLED,
            Appointment.scheduled_at >= day_start,
            Appointment.scheduled_at < day_end
        )
        existing_appts = self.session.exec(stm).all()
        
        for appt in existing_appts:
            appt_start = appt.scheduled_at
            appt_end = appt_start + timedelta(minutes=appt.duration_minutes)
            
            if appt_start < req_end and appt_end > req_start:
                raise HTTPException(status_code=409, detail="Provider unavailable (Conflict with existing appointment)")

        # 2. Create
        duration = int((req_end - req_start).total_seconds() / 60)
        
        appt = Appointment(
            tenant_id=tenant_id,
            patient_id=data.patient_id,
            provider_id=data.provider_id,
            scheduled_at=req_start,
            duration_minutes=duration,
            type=data.type,
            reason=data.reason,
            notes=data.notes,
            status=AppointmentStatus.SCHEDULED
        )
        self.session.add(appt)
        self.session.commit()
        self.session.refresh(appt)

        patient = self.session.get(Patient, data.patient_id)
        if patient and patient.email:
            email_service.send_appointment_confirmation(
                patient.email,
                patient_name=f"{patient.first_name} {patient.last_name}".strip(),
                appointment_at=appt.start_time.strftime("%Y-%m-%d %H:%M"),
                appointment_type=appt.type or "Consultation",
            )

        return appt

    def check_in(self, tenant_id: UUID, appointment_id: UUID) -> Appointment:
        appt = self.session.exec(
            select(Appointment).where(
                Appointment.id == appointment_id,
                Appointment.tenant_id == tenant_id
            )
        ).first()
        if not appt:
            raise HTTPException(status_code=404, detail="Appointment not found")
            
        appt.status = AppointmentStatus.CHECKED_IN
        self.session.add(appt)
        self.session.commit()
        self.session.refresh(appt)

        patient = self.session.get(Patient, appt.patient_id)
        provider = self.session.get(SysUser, appt.provider_id)
        if provider and provider.email:
            email_service.send_patient_waiting(
                provider.email,
                patient_name=(f"{patient.first_name} {patient.last_name}".strip() if patient else "Patient"),
                checked_in_at=datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
            )

        return appt

    def list_appointments(self, tenant_id: UUID, start: datetime, end: datetime, staff_id: Optional[UUID] = None) -> List[Appointment]:
        query = select(Appointment).where(
            Appointment.tenant_id == tenant_id,
            Appointment.scheduled_at >= start,
            Appointment.scheduled_at <= end
        )
        if staff_id:
            query = query.where(Appointment.provider_id == staff_id)
            
        return self.session.exec(query).all()

    def get_appointment(self, tenant_id: UUID, appointment_id: UUID) -> Appointment:
        appt = self.session.exec(
            select(Appointment).where(
                Appointment.id == appointment_id,
                Appointment.tenant_id == tenant_id
            )
        ).first()
        if not appt:
            raise HTTPException(status_code=404, detail="Appointment not found")
        return appt

    def update_appointment(self, tenant_id: UUID, appointment_id: UUID, data: AppointmentUpdate) -> Appointment:
        appt = self.session.exec(
            select(Appointment).where(
                Appointment.id == appointment_id,
                Appointment.tenant_id == tenant_id
            )
        ).first()
        if not appt:
            raise HTTPException(status_code=404, detail="Appointment not found")
        
        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(appt, key, value)
            
        self.session.add(appt)
        self.session.commit()
        self.session.refresh(appt)
        return appt

    def cancel_appointment(self, tenant_id: UUID, appointment_id: UUID) -> Appointment:
        appt = self.session.exec(
            select(Appointment).where(
                Appointment.id == appointment_id,
                Appointment.tenant_id == tenant_id
            )
        ).first()
        if not appt:
            raise HTTPException(status_code=404, detail="Appointment not found")
            
        appt.status = AppointmentStatus.CANCELLED
        self.session.add(appt)
        self.session.commit()
        self.session.refresh(appt)
        return appt
