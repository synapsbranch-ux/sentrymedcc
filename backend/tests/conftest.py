import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.db import engine
from sqlmodel import Session
from app.api.deps import get_db

@pytest.fixture(name="test_db")
def get_test_db():
    # In a real test env, we might use a separate DB or rollback transaction.
    # Here using the main dev DB as per current workflow.
    with Session(engine) as session:
        yield session

@pytest.fixture(name="client")
def client_fixture():
    from fastapi.testclient import TestClient
    with TestClient(app) as client:
        yield client

@pytest.fixture(name="admin_token_headers")
def admin_token_fixture(client):
    login_data = {"email": "admin_a@sentrymed.cc", "password": "TestPassword123!"}
    response = client.post("/api/v1/auth/login", json=login_data)
    if response.status_code != 200:
        pytest.fail(f"Login Failed: {response.text}")
    return {"Authorization": f"Bearer {response.json()['access_token']}", "X-Tenant-Slug": "tenant-a"}

@pytest.fixture(name="super_admin_token_headers")
def super_admin_token_fixture(client):
    login_data = {"email": "super_admin@sentrymed.cc", "password": "TestPassword123!"}
    response = client.post("/api/v1/auth/login", json=login_data)
    if response.status_code != 200:
        pytest.fail(f"Super Admin Login Failed: {response.text}")
    return {"Authorization": f"Bearer {response.json()['access_token']}"}

from unittest.mock import MagicMock

@pytest.fixture(autouse=True)
def mock_auth_service(monkeypatch):
    """
    Mock AuthService to prevent real AWS calls during tests.
    """
    mock = MagicMock()
    # Mock defaults
    mock.admin_create_user.return_value = {"Username": "mock_user_id"}
    mock.admin_set_user_password.return_value = None
    mock.admin_disable_user.return_value = None
    mock.admin_enable_user.return_value = None
    
    # Patch instances in services
    monkeypatch.setattr("app.services.user_service.auth_service", mock)
    monkeypatch.setattr("app.services.tenant_service.auth_service", mock)
    return mock

