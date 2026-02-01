
import pytest
from uuid import uuid4
from fastapi.testclient import TestClient
from app.models.user import SysUser
from app.models.tenant import Tenant, Institution, UserInstitution
from app.core.security import get_password_hash
from app.api.deps import get_db

# Uses fixtures from conftest.py: client, admin_token_headers

def test_create_user_in_tenant(client: TestClient, admin_token_headers: dict, test_db):
    """
    Test 1: Tenant Admin creates a new user (Happy Path).
    """
    email = f"nurse_{uuid4().hex[:6]}@test.com"
    response = client.post(
        "/api/v1/users/",
        headers=admin_token_headers,
        json={
            "email": email,
            "password": "password123",
            "role_code": "NURSE", # Assumes seeded
            "first_name": "New",
            "last_name": "Nurse"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == email
    assert "role_id" in data

def test_tenant_isolation_list(client: TestClient, admin_token_headers: dict, test_db):
    """
    Test 2: Tenant Admin from Tenant A cannot see users from Tenant B.
    """
    # Verifies list only returns tenant-a's users (checked implicitly by list length or content)
    response = client.get("/api/v1/users/", headers=admin_token_headers)
    assert response.status_code == 200
    users = response.json()
    # Check that no user from tenant-b is here (e.g. doctor_b) if known
    # Assuming seed data:
    emails = [u['email'] for u in users]
    assert "doctor_b@sentrymed.cc" not in emails

def test_block_user(client: TestClient, admin_token_headers: dict, test_db):
    """
    Test 3: Block a user.
    """
    # Create first
    email = f"bad_actor_{uuid4().hex[:6]}@test.com"
    create_res = client.post(
        "/api/v1/users/",
        headers=admin_token_headers,
        json={
            "email": email,
            "password": "password123",
            "role_code": "DOCTOR",
            "first_name": "Bad",
            "last_name": "Actor"
        }
    )
    user_id = create_res.json()["id"]
    
    # Block
    block_res = client.put(
        f"/api/v1/users/{user_id}/status",
        headers=admin_token_headers,
        json={"is_active": False}
    )
    assert block_res.status_code == 200
    assert block_res.json()["is_active"] is False

def test_create_user_invalid_role(client: TestClient, admin_token_headers: dict):
    response = client.post(
        "/api/v1/users/",
        headers=admin_token_headers,
        json={
            "email": "fail@test.com",
            "password": "password123",
            "role_code": "INVALID_ROLE", 
            "first_name": "Fail",
            "last_name": "Role"
        }
    )
    assert response.status_code == 400
