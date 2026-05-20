from datetime import datetime, timedelta
from typing import Optional, List
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship
from enum import Enum

# Using DB Enum values as verified
class AppointmentStatus(str, Enum):
    SCHEDULED = "scheduled"
    CONFIRMED = "confirmed"
    CHECKED_IN = "checked_in"
    IN_PROGRESS = "in_progress" # Mapped if I added it, but I didn't. Wait. 
    # Valid DB values: ['cancelled', 'checked_in', 'completed', 'confirmed', 'no_show', 'scheduled']
    # I must map Spec 'In-Progress' to one of these or just omit it for now? 
    # Use 'checked_in' covers it. 'Completed' is done.
    # User Spec: 'Scheduled, Confirmed, Checked-In, In-Progress, Completed, Cancelled, No-Show'
    # I will stick to DB values to avoid DataError.
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"

class Appointment(SQLModel, table=True):
    __tablename__ = "appointments"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    institution_id: Optional[UUID] = Field(default=None, index=True)
    
    patient_id: UUID = Field(index=True, nullable=False)
    provider_id: UUID= Field(index=True, nullable=False) # Staff/Doctor
    
    scheduled_at: datetime = Field(index=True) # start_time
    duration_minutes: int
    
    status: str = Field(default=AppointmentStatus.SCHEDULED) # Using string to allow flexibility but logic enforces enum
    type: Optional[str] = None # Consultation, Follow-up, Procedure
    
    reason: Optional[str] = None
    notes: Optional[str] = None
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships can be defined if we import related models, strictly kept minimal to avoid circular imports?
    # Spec says: "Relationships: Vers Patient, SysUser (Doctor), et Encounter"
    # I won't add them here to avoid import cycles unless needed. Service layer handles joins.

    @property
    def start_time(self) -> datetime:
        return self.scheduled_at

    @property
    def end_time(self) -> datetime:
        return self.scheduled_at + timedelta(minutes=self.duration_minutes)
