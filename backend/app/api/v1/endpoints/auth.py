from fastapi import APIRouter, Depends, HTTPException, status, Body
from app.services.auth_srv import auth_service
from app.models.auth import (
    LoginRequest, Token, RefreshTokenRequest, 
    ForgotPasswordRequest, ForgotPasswordConfirmRequest, 
    ChangePasswordRequest, UserResponse, TokenPayload, ForceChangePasswordRequest,
    UserUpdate
)
from app.core.security import get_current_user, get_current_user_and_token
from app.api.deps import get_db
from app.services.context_service import ContextService
from sqlmodel import Session

router = APIRouter()

@router.post("/login", response_model=Token)
def login(data: LoginRequest = Body(...)):
    """
    Login with Email and Password. 
    May return 403 with X-Challenge header if NEW_PASSWORD_REQUIRED.
    """
    return auth_service.login(data)

@router.post("/force-change-password", response_model=Token)
def force_change_password(data: ForceChangePasswordRequest):
    """
    Complete the NEW_PASSWORD_REQUIRED challenge.
    """
    return auth_service.respond_to_new_password_challenge(
        session=data.session,
        username=data.username,
        new_password=data.new_password
    )

@router.post("/refresh", response_model=Token)
def refresh_token(data: RefreshTokenRequest = Body(...)):
    """Refresh access token"""
    return auth_service.refresh_token(data.refresh_token)

@router.post("/logout")
def logout(user_data: tuple[TokenPayload, str] = Depends(get_current_user_and_token)): 
    current_user, token_str = user_data
    auth_service.logout_global(token_str)
    return {"message": "Successfully logged out"}

@router.post("/forgot-password")
def forgot_password(data: ForgotPasswordRequest):
    """Request password reset code"""
    auth_service.forgot_password(data.email)
    return {"message": "If email exists, reset code sent"}

@router.post("/reset-password")
def reset_password(data: ForgotPasswordConfirmRequest):
    """Reset password with code"""
    auth_service.confirm_forgot_password(data)
    return {"message": "Password reset successfully"}

@router.post("/change-password")
def change_password(
    data: ChangePasswordRequest,
    user_data: tuple[TokenPayload, str] = Depends(get_current_user_and_token),
): 
    current_user, token_str = user_data
    auth_service.change_password(data, token_str)
    return {"message": "Password changed successfully"}

@router.get("/me", response_model=UserResponse)
def read_users_me(
    current_user: TokenPayload = Depends(get_current_user),
    session: Session = Depends(get_db)
):
    """Get current user profile"""
    email = current_user.email
    
    # If no email in token, try cognito_username (sometimes email) or query DB
    if not email and current_user.cognito_username:
        # Cognito username is often the email
        if "@" in current_user.cognito_username:
            email = current_user.cognito_username
    
    if not email:
        # Fallback to DB - look up by email stored in cognito_username if it's an email
        from app.models.user import SysUser
        from sqlmodel import select
        
        # Try to find user by cognito_username as email
        if current_user.cognito_username:
            stmt = select(SysUser).where(SysUser.email == current_user.cognito_username)
            user = session.exec(stmt).first()
            if user:
                email = user.email
    
    # Final fallback - if still no email, use a placeholder to avoid crash
    if not email:
        email = current_user.cognito_username or f"user-{current_user.sub}@unknown"
            
    return UserResponse(
        id=current_user.sub,
        email=email,
        role=current_user.role or "user"
    )

@router.put("/me")
def update_user_me(
    user_data: tuple[TokenPayload, str] = Depends(get_current_user_and_token),
    update_data: UserUpdate = Body(...)
):
    current_user, token_str = user_data
    
    attributes = []
    if update_data.first_name:
        attributes.append({"Name": "given_name", "Value": update_data.first_name})
    if update_data.last_name:
        attributes.append({"Name": "family_name", "Value": update_data.last_name})
        
    if attributes:
        auth_service.update_user_attributes(token_str, attributes)
        
    return {"message": "Profile updated successfully"}

@router.get("/manifest/{slug}")
def get_tenant_manifest(
    slug: str,
    session: Session = Depends(get_db)
):
    """
    Public endpoint to get tenant branding/settings by slug.
    Used by:
    1. Frontend Login Page (White-labeling)
    2. Staff/Admin Dashboard (Theming & Header Logo)
    """
    ctx_service = ContextService(session)
    tenant = ctx_service.resolve_tenant_by_slug(slug)
    
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found"
        )
        
    # Default manifest structure if settings is empty
    # dashboard_bg_color can be added here if needed in future
    defaults = {
        "branding": {
            "logo_url": "/logo.png",         # Login & Dashboard Header
            "primary_color": "#0f172a",      # Buttons, Links, Dashboard Active States
            "login_bg_url": None             # Login Page Background only
        },
        "modules": {}
    }
    
    # Merge with tenant.settings
    settings = tenant.settings or {}
    branding = settings.get("branding", defaults["branding"])
    
    return {
        "branding": branding,
        "modules": settings.get("modules", {})
    }
