from pydantic import BaseModel, Field, root_validator
from typing import Optional
from datetime import datetime, timedelta
from uuid import UUID
from app.models.appointment import AppointmentStatus

class AppointmentBase(BaseModel):
    patient_id: UUID
    provider_id: UUID
    start_time: datetime
    end_time: datetime
    type: str
    reason: str
    notes: Optional[str] = None

class AppointmentCreate(AppointmentBase):
    @root_validator(skip_on_failure=True)
    def check_times(cls, values):
        start = values.get('start_time')
        end = values.get('end_time')
        if start and end and end <= start:
            raise ValueError('End time must be after start time')
        return values

class AppointmentUpdate(BaseModel):
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    type: Optional[str] = None
    reason: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = None

class AppointmentRead(AppointmentBase):
    id: UUID
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class CheckInRequest(BaseModel):
    # Any check-in specific fields? none for now
    pass
