
import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

# Uses fixtures from conftest.py: client, super_admin_token_headers, admin_token_headers

def test_module_3_create_tenant_flow(client: TestClient, super_admin_token_headers):
    # 1. Create Tenant (Happy Path)
    new_slug = f"hosp-{uuid4().hex[:6]}"
    payload = {
        "name": "Integration Test Hospital",
        "slug": new_slug,
        "admin_email": f"admin-{new_slug}@test.cc",
        "admin_name": "Test Admin",
        "admin_password": "StrongPass123!",
        "plan_id": "tier_pro"
    }
    
    response = client.post("/api/v1/tenants/", json=payload, headers=super_admin_token_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["slug"] == new_slug
    assert data["status"] == "active"
    tenant_id = data["id"]
    
    # 2. List Tenants
    list_resp = client.get("/api/v1/tenants/", headers=super_admin_token_headers)
    assert list_resp.status_code == 200
    tenants = list_resp.json()
    assert any(t["id"] == tenant_id for t in tenants)
    
    # 3. Update Status (Block)
    block_resp = client.put(f"/api/v1/tenants/{tenant_id}/status", json={"status": "suspended"}, headers=super_admin_token_headers)
    assert block_resp.status_code == 200
    assert block_resp.json()["status"] == "suspended"
    
    # 4. Update Subscription
    sub_resp = client.put(f"/api/v1/tenants/{tenant_id}/subscription", json={"plan_id": "tier_enterprise"}, headers=super_admin_token_headers)
    assert sub_resp.status_code == 200
    assert sub_resp.json()["subscription_id"] == "tier_enterprise"

def test_module_3_rbac_protection(client: TestClient, admin_token_headers):
    # Tenant Admin trying to access Module 3 endpoints
    
    # 1. Try to List Tenants
    response = client.get("/api/v1/tenants/", headers=admin_token_headers)
    # Should be 403 Forbidden (PermissionGuard required_roles=['SUPER_ADMIN'])
    assert response.status_code == 403
    
    # 2. Try to Create Tenant
    payload = {
        "name": "Hacker Hospital",
        "slug": "hacker-hosp",
        "admin_email": "hack@test.cc",
        "admin_name": "Hacker",
        "admin_password": "Pass",
        "plan_id": "free"
    }
    create_resp = client.post("/api/v1/tenants/", json=payload, headers=admin_token_headers)
    assert create_resp.status_code == 403
