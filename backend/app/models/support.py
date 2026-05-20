from sqlmodel import SQLModel, Field
from sqlalchemy import Column
from sqlalchemy.dialects.postgresql import JSONB
from uuid import UUID
from datetime import datetime
from typing import Optional, Any

class SupportTicket(SQLModel, table=True):
    __tablename__ = "support_tickets"
    
    id: UUID = Field(default=None, primary_key=True)
    tenant_id: UUID = Field(foreign_key="tenants.id")
    user_id: UUID = Field(foreign_key="sys_users.id")
    subject: str
    status: str = "open" # 'open', 'resolved', 'closed'
    priority: str = "medium"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class TicketMessage(SQLModel, table=True):
    __tablename__ = "ticket_messages"
    
    id: UUID = Field(default=None, primary_key=True)
    ticket_id: UUID = Field(foreign_key="support_tickets.id")
    sender_id: UUID = Field(foreign_key="sys_users.id")
    message: str
    attachments: Optional[Any] = Field(default=None, sa_column=Column(JSONB, nullable=True))
    created_at: datetime = Field(default_factory=datetime.utcnow)
