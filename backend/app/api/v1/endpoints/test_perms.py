from fastapi import APIRouter, Depends, Request
from app.core.middleware import PermissionGuard

router = APIRouter()

@router.get("/isolation-check", dependencies=[Depends(PermissionGuard())])
def check_isolation(request: Request):
    """
    Verifies that the user has passed the Tenant Isolation check.
    Returns the resolved Tenant Name to prove context hydration.
    """
    return {
        "message": "Isolation Check Passed",
        "tenant_id": str(request.state.tenant_id),
        "tenant_slug": request.state.tenant.slug,
        "user_email": request.state.user.email
    }

@router.post("/prescriptions", dependencies=[Depends(PermissionGuard(required_permissions=["prescriptions:create"]))])
def create_prescription_test():
    """
    Verifies RBAC. Only Roles with 'prescriptions:create' (e.g., DOCTOR) should access this.
    """
    return {"message": "Prescription Access Granted"}
