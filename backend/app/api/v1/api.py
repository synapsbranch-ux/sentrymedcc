from fastapi import APIRouter
from app.api.v1.endpoints import auth

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
from app.api.v1.endpoints import users
api_router.include_router(users.router, prefix="/users", tags=["users"])
from app.api.v1.endpoints import roles
api_router.include_router(roles.router, prefix="/roles", tags=["roles"])
from app.api.v1.endpoints import tenants
api_router.include_router(tenants.router, prefix="/tenants", tags=["tenants"])

from app.api.v1.endpoints import test_perms
api_router.include_router(test_perms.router, prefix="/test/perms", tags=["test"])

from app.api.v1.endpoints import patients
api_router.include_router(patients.router, prefix="/patients", tags=["patients"])

from app.api.v1.endpoints import appointments
api_router.include_router(appointments.router, prefix="/appointments", tags=["appointments"])

from app.api.v1.endpoints import encounters
api_router.include_router(encounters.router, prefix="/encounters", tags=["encounters"])

from app.api.v1.endpoints import prescriptions
api_router.include_router(prescriptions.router, prefix="/prescriptions", tags=["prescriptions"])

from app.api.v1.endpoints import inventory
api_router.include_router(inventory.router, prefix="/inventory", tags=["inventory"])

from app.api.v1.endpoints import billing
api_router.include_router(billing.router, prefix="/invoices", tags=["billing"])

from app.api.v1.endpoints import lab
api_router.include_router(lab.router, prefix="/lab", tags=["lab"])

from app.api.v1.endpoints import pharmacy
api_router.include_router(pharmacy.router, prefix="/pharmacy", tags=["pharmacy"])

from app.api.v1.endpoints import dashboard
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])

from app.api.v1.endpoints import documents
api_router.include_router(documents.router, prefix="/documents", tags=["documents"])

from app.api.v1.endpoints import claims
api_router.include_router(claims.router, prefix="/claims", tags=["claims"])

from app.api.v1.endpoints import agent
api_router.include_router(agent.router, prefix="/agent", tags=["agent"])

