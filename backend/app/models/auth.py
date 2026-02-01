from pydantic import BaseModel, EmailStr, Field, SecretStr
from typing import Optional

# --- Token Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    refresh_token: Optional[str] = None
    id_token: Optional[str] = None
    expires_in: int

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    email: Optional[str] = None
    cognito_username: Optional[str] = None
    role: Optional[str] = None

# --- Auth Request Schemas ---
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ForgotPasswordConfirmRequest(BaseModel):
    email: EmailStr
    code: str
    new_password: str

class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str

class ForceChangePasswordRequest(BaseModel):
    session: str # The session string returned by Cognito challenge
    username: str
    new_password: str

# --- User Response Schema for /me ---
class UserResponse(BaseModel):
    id: str # Cognito Sub or DB ID
    email: str  # Changed from EmailStr to str to handle fallback cases
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: str
    is_active: bool = True

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
