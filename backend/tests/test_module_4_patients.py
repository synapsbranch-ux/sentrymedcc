import pytest
from fastapi.testclient import TestClient
from datetime import datetime
from app.main import app

# Configuration matching seed data
TEST_PASSWORD = "TestPassword123!"
DOCTOR_A = "doctor_a@sentrymed.cc"
DOCTOR_B = "doctor_b@sentrymed.cc"
NURSE_A = "nurse_a@sentrymed.cc"

TENANT_A_SLUG = "tenant-a"
TENANT_B_SLUG = "tenant-b"

@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c

def get_auth_headers(client, email, tenant_slug):
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": TEST_PASSWORD})
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}", "X-Tenant-Slug": tenant_slug}

@pytest.fixture
def doctor_a_headers(client):
    return get_auth_headers(client, DOCTOR_A, TENANT_A_SLUG)

@pytest.fixture
def doctor_b_headers(client):
    return get_auth_headers(client, DOCTOR_B, TENANT_B_SLUG)

@pytest.fixture
def nurse_a_headers(client):
    return get_auth_headers(client, NURSE_A, TENANT_A_SLUG)

def test_tenant_isolation(client, doctor_a_headers, doctor_b_headers):
    # 1. Doctor A creates patient
    ts = int(datetime.utcnow().timestamp())
    payload = {
        "first_name": f"Iso_{ts}",
        "last_name": "Check",
        "date_of_birth": "1990-01-01",
        "gender": "male",
        "email": f"iso_{ts}@test.com"
    }
    resp = client.post("/api/v1/patients/", headers=doctor_a_headers, json=payload)
    assert resp.status_code == 201
    patient_id = resp.json()["id"]

    # 2. Doctor B tries to read it -> 404
    resp_b = client.get(f"/api/v1/patients/{patient_id}", headers=doctor_b_headers)
    assert resp_b.status_code == 404

def test_duplicate_check(client, doctor_a_headers):
    ts = int(datetime.utcnow().timestamp())
    payload = {
        "first_name": f"Dup_{ts}",
        "last_name": "Tester",
        "date_of_birth": "1985-05-20",
        "gender": "female"
    }
    client.post("/api/v1/patients/", headers=doctor_a_headers, json=payload)
    resp2 = client.post("/api/v1/patients/", headers=doctor_a_headers, json=payload)
    assert resp2.status_code == 409

def test_rbac_write_restrictions(client, nurse_a_headers, doctor_a_headers):
    # 1. Nurse creates patient
    ts = int(datetime.utcnow().timestamp())
    payload = {
        "first_name": f"Rbac_{ts}",
        "last_name": "Patient",
        "date_of_birth": "2000-01-01",
        "gender": "male"
    }
    resp = client.post("/api/v1/patients/", headers=nurse_a_headers, json=payload)
    assert resp.status_code == 201
    patient_id = resp.json()["id"]

    # 2. Nurse tries to add Medical History -> Forbidden
    history_payload = {
        "type": "medical",
        "description": "Asthma",
        "is_active": True
    }
    resp_hist = client.post(f"/api/v1/patients/{patient_id}/history", headers=nurse_a_headers, json=history_payload)
    assert resp_hist.status_code == 403 

    # 3. Doctor tries -> Allowed
    resp_doc = client.post(f"/api/v1/patients/{patient_id}/history", headers=doctor_a_headers, json=history_payload)
    assert resp_doc.status_code == 200
