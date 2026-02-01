import sys
import os
import secrets
import string
from sqlmodel import Session, select
from contextlib import contextmanager

# Add parent dir to path to allow imports
current_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.dirname(current_dir)
sys.path.append(backend_dir)

from app.core.db import engine
from app.models.user import SysUser, Role
from app.services.auth_srv import auth_service
from app.core.security import get_password_hash

# Configuration
USER_EMAIL = "joseph.samuel@sentrymed.cc"
USER_NAME = "Joseph Samuel" # Name not stored in SysUser but used for display/logging
INITIAL_PASSWORD = "Password123!" # Change this!

def get_or_create_super_admin_role(session: Session) -> Role:
    role = session.exec(select(Role).where(Role.code == "SUPER_ADMIN")).first()
    if not role:
        print("Creating SUPER_ADMIN role...")
        role = Role(
            code="SUPER_ADMIN",
            name="Super Administrator",
            description="Full access to all SaaS resources",
            is_system=True,
            permissions={"*": "*"}
        )
        session.add(role)
        session.commit()
        session.refresh(role)
    else:
        print("SUPER_ADMIN role exists.")
    return role

def create_super_admin():
    print(f"--- Creating SaaS Admin: {USER_NAME} ({USER_EMAIL}) ---")
    
    with Session(engine) as session:
        # 1. Ensure Role Exists
        role = get_or_create_super_admin_role(session)
        
        # 2. Check if User Exists in DB
        existing_user = session.exec(select(SysUser).where(SysUser.email == USER_EMAIL)).first()
        if existing_user:
            print(f"User {USER_EMAIL} already exists in Database. Skipping DB creation.")
            user_id = existing_user.id
        else:
            print("Creating User in Database...")
            new_user = SysUser(
                email=USER_EMAIL,
                password_hash=get_password_hash(INITIAL_PASSWORD),
                role_id=role.id,
                is_active=True
            )
            session.add(new_user)
            session.commit()
            session.refresh(new_user)
            user_id = new_user.id
            print(f"User created in DB with ID: {user_id}")

        # 3. Sync with Cognito
        print("Syncing with Cognito...")
        try:
            # Check if user exists (by trying to create)
            # We use admin_create_user which handles "already exists" via exception
            # But we properly catch it in auth_srv. Let's try to set password directly first?
            # Or just follow the standard path: create_user (catches exist) -> set_password
            
            try:
                auth_service.admin_create_user(USER_EMAIL, INITIAL_PASSWORD)
                print("User created in Cognito.")
            except Exception as e:
                # If 409, it means user exists, which is fine.
                if "User already exists" in str(e) or "UsernameExistsException" in str(e):
                    print("User already exists in Cognito.")
                else:
                    # Reraise needed? The auth_service raises HTTPException, so we catch generic Exception or HTTPException
                    # Let's verify password if it exists
                    print(f"Note: User might already exist in Cognito: {e}")

            # Force set password to ensure it matches what we expect
            print("Setting permanent password in Cognito...")
            auth_service.admin_set_user_password(USER_EMAIL, INITIAL_PASSWORD, permanent=True)
            print("Password set successfully.")

        except Exception as e:
            print(f"Error interacting with Cognito: {e}")
            return

    print("--- SUCCESS ---")
    print(f"User: {USER_EMAIL}")
    print(f"Password: {INITIAL_PASSWORD}")
    print("------------------------------------------------")

if __name__ == "__main__":
    create_super_admin()
