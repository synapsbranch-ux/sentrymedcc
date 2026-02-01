from sqlmodel import SQLModel, Field
from uuid import UUID
from datetime import datetime
from typing import Optional

class AIChatSession(SQLModel, table=True):
    __tablename__ = "ai_chat_sessions"
    
    id: UUID = Field(default=None, primary_key=True)
    user_id: UUID = Field(foreign_key="sys_users.id")
    title: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class AIChatMessage(SQLModel, table=True):
    __tablename__ = "ai_chat_messages"
    
    id: UUID = Field(default=None, primary_key=True)
    session_id: UUID = Field(foreign_key="ai_chat_sessions.id")
    role: str # 'user', 'assistant', 'system'
    content: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
