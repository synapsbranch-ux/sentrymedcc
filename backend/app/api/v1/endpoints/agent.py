"""
AI Agent Chat Endpoint

POST /api/v1/agent/chat
- Authenticated via PermissionGuard (requires 'ai:access' permission)
- Receives conversation history + user message
- Returns the agent's response
"""

from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlmodel import Session

from app.api.deps import get_db
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.agent.agent import run_agent
from app.agent.tools.base import AgentContext

router = APIRouter()


class ChatMessage(BaseModel):
    role: str  # "user" or "model"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []


class ChatResponse(BaseModel):
    response: str


@router.post("/chat", response_model=ChatResponse)
def agent_chat(
    request: Request,
    body: ChatRequest,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["ai:access"])),
    session: Session = Depends(get_db),
):
    """
    Send a message to the medical AI agent.
    The agent has access to patient search, clinical summaries,
    appointment management, and lab order tools.
    All tool calls are scoped to the authenticated user's tenant.
    """
    tenant_id: UUID = request.state.tenant_id

    context = AgentContext(
        user=current_user,
        db=session,
        user_tenant_id=tenant_id,
    )

    history = [{"role": msg.role, "content": msg.content} for msg in (body.history or [])]

    try:
        response_text = run_agent(
            context=context,
            conversation_history=history,
            user_message=body.message,
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Agent error: {str(e)}"
        )

    return ChatResponse(response=response_text)
