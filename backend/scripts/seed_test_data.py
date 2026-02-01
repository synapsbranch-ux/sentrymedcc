import sys
import os
import secrets
import boto3
import uuid
from typing import Optional
from sqlmodel import Session, select

# Add backend directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

# Correct import based on previous verification
from app.core.db import engine
from app.models.tenant import Tenant, Institution, UserInstitution
from app.models.user import SysUser, Role
from app.core.config import settings

# Configuration
TEST_PASSWORD = "TestPassword123!"
COGNITO_POOL_ID = settings.COGNITO_USER_POOL_ID
COGNITO_CLIENT = boto3.client('cognito-idp', region_name='us-east-1')

def get_or_create_cognito_user(email: str, group_name: str) -> str:
    """
    Creates user in Cognito if not exists, sets password, and returns 'sub' (UUID).
    """
    print(f"Checking Cognito User: {email}...")
    try:
        # Check if exists
        response = COGNITO_CLIENT.admin_get_user(
            UserPoolId=COGNITO_POOL_ID,
            Username=email
        )
        # Extract sub
        for attr in response['UserAttributes']:
            if attr['Name'] == 'sub':
                return attr['Value']
    except COGNITO_CLIENT.exceptions.UserNotFoundException:
        print(f"Creating Cognito User: {email}")
        try:
            # Create
            response = COGNITO_CLIENT.admin_create_user(
                UserPoolId=COGNITO_POOL_ID,
                Username=email,
                UserAttributes=[
                    {'Name': 'email', 'Value': email},
                    {'Name': 'email_verified', 'Value': 'true'}
                ],
                MessageAction='SUPPRESS' # Don't send email
            )
            # Set Password (Permanent)
            COGNITO_CLIENT.admin_set_user_password(
                UserPoolId=COGNITO_POOL_ID,
                Username=email,
                Password=TEST_PASSWORD,
                Permanent=True
            )
            
            # Extract sub
            for attr in response['User']['Attributes']:
                if attr['Name'] == 'sub':
                    return attr['Value']
        except Exception as e:
            print(f"Error creating/setting password for {email}: {e}")
            raise e

    except Exception as e:
        print(f"Error managing Cognito user {email}: {e}")
        raise e
        
    return None

def seed_test_data():
    with Session(engine) as session:
        print("--- Seeding Tenants & Institutions ---")
        
        # 1. Tenants
        tenants = [
            {"name": "General Hospital A", "slug": "tenant-a", "status": "active"},
            {"name": "Private Clinic B", "slug": "tenant-b", "status": "active"},
        ]
        
        tenant_map = {} # slug -> obj
        
        for t_data in tenants:
            tenant = session.exec(select(Tenant).where(Tenant.slug == t_data['slug'])).first()
            if not tenant:
                # Explicitly generate ID to avoid FlushError
                t_data['id'] = uuid.uuid4()
                tenant = Tenant(**t_data)
                session.add(tenant)
                print(f"Created Tenant: {tenant.name}")
            else:
                 print(f"Tenant exists: {tenant.name}")
            
            session.commit()
            session.refresh(tenant)
            tenant_map[t_data['slug']] = tenant

        # 2. Institutions (1 per tenant)
        inst_map = {} # tenant_slug -> inst_obj
        
        for slug, tenant in tenant_map.items():
            inst_name = f"{tenant.name} Main Branch"
            inst = session.exec(select(Institution).where(Institution.name == inst_name)).first()
            if not inst:
                inst = Institution(id=uuid.uuid4(), name=inst_name, tenant_id=tenant.id)
                session.add(inst)
                print(f"Created Institution: {inst.name}")
            else:
                 print(f"Institution exists: {inst.name}")
            
            session.commit()
            session.refresh(inst)
            inst_map[slug] = inst

        print("\n--- Seeding Users (Postgres + Cognito) ---")
        
        # 3. Users
        # Define scenarios
        users_to_seed = [
            # Tenant A Users
            {
                "email": "doctor_a@sentrymed.cc", 
                "role_code": "DOCTOR", 
                "tenant_slug": "tenant-a"
            },
            {
                "email": "nurse_a@sentrymed.cc", 
                "role_code": "NURSE", 
                "tenant_slug": "tenant-a"
            },
            {
                "email": "admin_a@sentrymed.cc",
                "role_code": "TENANT_ADMIN",
                "tenant_slug": "tenant-a"
            },
            # Tenant B User (Cross-Tenant Test)
            {
                "email": "doctor_b@sentrymed.cc", 
                "role_code": "DOCTOR", 
                "tenant_slug": "tenant-b"
            },
            # Super Admin (Global)
            {
                "email": "super_admin@sentrymed.cc", 
                "role_code": "SUPER_ADMIN", 
                "tenant_slug": "tenant-a" # Linked to A for convenience
            }
        ]

        for u_data in users_to_seed:
            # A. Cognito Layer
            cognito_sub = get_or_create_cognito_user(u_data['email'], u_data['role_code'])
            if not cognito_sub:
                print(f"Failed to get SUB for {u_data['email']}")
                continue
                
            # B. Postgres SysUser
            sys_user = session.exec(select(SysUser).where(SysUser.email == u_data['email'])).first()
            role = session.exec(select(Role).where(Role.code == u_data['role_code'])).first()
            
            if not role:
                print(f"CRITICAL: Role {u_data['role_code']} not found! Run seed_roles.py first.")
                continue

            if not sys_user:
                sys_user = SysUser(
                    id=uuid.UUID(cognito_sub), # CRITICAL: Sync IDs (Convert string to UUID)
                    email=u_data['email'],
                    password_hash="managed_by_cognito",
                    role_id=role.id,
                    is_active=True
                )
                session.add(sys_user)
                print(f"Created SysUser: {u_data['email']} (Role: {role.code})")
            else:
                # Update role if changed
                sys_user.role_id = role.id
                print(f"SysUser exists: {u_data['email']}")
            
            session.commit()
            session.refresh(sys_user)
            
            # C. UserInstitution Link
            target_inst = inst_map[u_data['tenant_slug']]
            
            # Check link
            link = session.exec(
                select(UserInstitution)
                .where(UserInstitution.user_id == sys_user.id)
                .where(UserInstitution.institution_id == target_inst.id)
            ).first()
            
            if not link:
                link = UserInstitution(
                    user_id=sys_user.id,
                    institution_id=target_inst.id,
                    is_primary=True
                )
                session.add(link)
                print(f"Linked {u_data['email']} -> {target_inst.name}")
                session.commit()
            else:
                print(f"Link exists: {u_data['email']} -> {target_inst.name}")

if __name__ == "__main__":
    seed_test_data()
