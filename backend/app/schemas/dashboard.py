from pydantic import BaseModel
from typing import List, Optional

class DashboardStats(BaseModel):
    total_staff: int
    active_doctors: int
    active_nurses: int
    total_patients: int = 0  # Placeholder for now until module is ready
    total_appointments: int = 0
