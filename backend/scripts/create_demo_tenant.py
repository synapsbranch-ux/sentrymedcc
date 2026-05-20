"""
Script to create a demo hospital tenant with a tenant admin user.
Bypasses Cognito (uses local DB auth fallback).
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlmodel import Session, select
from app.core.db import engine
from app.models.tenant import Tenant, Institution, UserInstitution
from app.models.user import SysUser, Role
from app.core.security import get_password_hash
from uuid import uuid4

TENANT_NAME = "Demo Hospital"
TENANT_SLUG = "demo-hospital"
ADMIN_EMAIL = "admin@demo-hospital.com"
ADMIN_PASSWORD = "Admin123!"
ADMIN_NAME = "Demo Admin"

def create_demo_tenant():
    with Session(engine) as session:
        # Check if tenant already exists
        existing = session.exec(select(Tenant).where(Tenant.slug == TENANT_SLUG)).first()
        if existing:
            print(f"Tenant '{TENANT_SLUG}' already exists (ID: {existing.id})")
            # Check admin user
            user = session.exec(select(SysUser).where(SysUser.email == ADMIN_EMAIL)).first()
            if user:
                print(f"Admin user '{ADMIN_EMAIL}' already exists (ID: {user.id})")
            else:
                print("Admin user not found. Creating...")
                _create_admin(session, existing.id, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME)
            return

        # 1. Create Tenant
        tenant = Tenant(
            id=uuid4(),
            name=TENANT_NAME,
            slug=TENANT_SLUG,
            status="active",
            subscription_id="free_tier",
            settings={
                "branding": {
                    "logo_url": "/logo.png",
                    "primary_color": "#0f172a",
                    "login_bg_url": None
                },
                "modules": {}
            }
        )
        session.add(tenant)
        session.flush()
        print(f"✓ Tenant created: {tenant.name} (ID: {tenant.id})")

        # 2. Create Institution
        institution = Institution(
            id=uuid4(),
            name=f"{TENANT_NAME} Main Campus",
            tenant_id=tenant.id
        )
        session.add(institution)
        session.flush()
        print(f"✓ Institution created: {institution.name} (ID: {institution.id})")

        # 3. Create Admin User
        new_admin = _create_admin(session, institution.id, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME)

        session.commit()
        print("\n=== DEMO TENANT READY ===")
        print(f"  Tenant slug   : {TENANT_SLUG}")
        print(f"  Admin email   : {ADMIN_EMAIL}")
        print(f"  Admin password: {ADMIN_PASSWORD}")
        print(f"\n  Login URL (tenantadmin): http://127.0.0.1:5175/{TENANT_SLUG}/login")
        print(f"  Login URL (staff):       http://127.0.0.1:5173/{TENANT_SLUG}/login")

def _create_admin(session, institution_id, email, password, name):
    # Fetch TENANT_ADMIN role
    role = session.exec(select(Role).where(Role.code == "TENANT_ADMIN")).first()
    if not role:
        print("ERROR: Role TENANT_ADMIN not found in DB. Run seed_roles.py first.")
        sys.exit(1)

    new_admin = SysUser(
        id=uuid4(),
        email=email,
        password_hash=get_password_hash(password),
        role_id=role.id,
        is_active=True,
        permissions_override={}
    )
    session.add(new_admin)
    session.flush()
    print(f"✓ Admin user created: {email} (ID: {new_admin.id})")

    # Link user to institution
    link = UserInstitution(
        user_id=new_admin.id,
        institution_id=institution_id,
        is_primary=True
    )
    session.add(link)
    print(f"✓ User linked to institution")
    return new_admin

if __name__ == "__main__":
    create_demo_tenant()
