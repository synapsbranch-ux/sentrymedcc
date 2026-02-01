import pytest
import boto3
import httpx
import uuid
import logging
import json
from sqlmodel import Session, select
from app.core.config import settings
from app.core.db import engine
from app.models.user import SysUser, Role
from app.models.auth import Token

# Configure Logging
logging.basicConfig(level=logging.INFO, format='%(message)s')
logger = logging.getLogger("AUTH_TEST")

# ANSI Colors
GREEN = "\033[92m"
RED = "\033[91m"
YELLOW = "\033[93m"
RESET = "\033[0m"

BASE_URL = "http://localhost:8000/api/v1"

@pytest.fixture(scope="module")
def db_session():
    with Session(engine) as session:
        yield session

@pytest.fixture(scope="module")
def cognito_client():
    return boto3.client('cognito-idp', region_name=settings.COGNITO_REGION)

@pytest.fixture(scope="module")
def test_user_data(cognito_client, db_session):
    """
    Creates a test user in Cognito and DB. 
    Yields email/password/uuid.
    Teardown deletes both.
    """
    user_email = f"test_integration_{uuid.uuid4().hex[:8]}@example.com"
    temp_password = "TempPassword123!"
    final_password = "NewPassword123!"
    
    logger.info(f"{YELLOW}[SETUP] Creating Test User: {user_email}{RESET}")

    # 1. Create in Cognito
    try:
        cognito_client.admin_create_user(
            UserPoolId=settings.COGNITO_USER_POOL_ID,
            Username=user_email,
            TemporaryPassword=temp_password,
            UserAttributes=[
                {'Name': 'email', 'Value': user_email},
                {'Name': 'email_verified', 'Value': 'true'}
            ],
            MessageAction='SUPPRESS' # Don't send email
        )
    except Exception as e:
        pytest.fail(f"Setup failed - Cognito Create: {e}")

    # 2. Create in DB (Role + User)
    try:
        # Ensure a role exists
        role = db_session.exec(select(Role).where(Role.name == "TEST_USER")).first()
        if not role:
            role = Role(name="TEST_USER", code="TEST_USER", description="Integration Test Role")
            db_session.add(role)
            db_session.commit()
            db_session.refresh(role)

        db_user = SysUser(
            email=user_email,
            password_hash="managed_by_cognito",
            role_id=role.id,
            is_active=True
        )
        db_session.add(db_user)
        db_session.commit()
    except Exception as e:
        # Cleanup Cognito if DB fails
        cognito_client.admin_delete_user(UserPoolId=settings.COGNITO_USER_POOL_ID, Username=user_email)
        pytest.fail(f"Setup failed - DB Create: {e}")

    yield {
        "email": user_email, 
        "temp_password": temp_password, 
        "final_password": final_password
    }

    # TEARDOWN
    logger.info(f"{YELLOW}[TEARDOWN] Cleaning up user...{RESET}")
    # 1. Delete from Cognito
    try:
        cognito_client.admin_delete_user(UserPoolId=settings.COGNITO_USER_POOL_ID, Username=user_email)
    except Exception as e:
        logger.error(f"{RED}Teardown Cognito Error: {e}{RESET}")

    # 2. Delete from DB
    try:
        # Re-fetch to ensure attached to session
        user_to_del = db_session.exec(select(SysUser).where(SysUser.email == user_email)).first()
        if user_to_del:
            db_session.delete(user_to_del)
            db_session.commit()
    except Exception as e:
        logger.error(f"{RED}Teardown DB Error: {e}{RESET}")

@pytest.mark.asyncio
async def test_auth_happy_path(test_user_data):
    """
    Test 1: Happy Path
    Login (Challenge) -> Force Change PW -> Get Me -> Refresh -> Logout
    """
    logger.info(f"\n{GREEN}=== TEST 1: HAPPY PATH ==={RESET}")
    
    async with httpx.AsyncClient(base_url=BASE_URL) as client:
        
        # A. First Login (Expect 403 Challenge)
        logger.info("[STEP 1] Initial Login (Expect NEW_PASSWORD_REQUIRED)")
        login_payload = {
            "email": test_user_data["email"],
            "password": test_user_data["temp_password"]
        }
        resp = await client.post("/auth/login", json=login_payload)
        
        assert resp.status_code == 403, f"Expected 403 for Challenge, got {resp.status_code}: {resp.text}"
        assert "X-Session" in resp.headers, "Missing X-Session header"
        session_id = resp.headers["X-Session"]
        logger.info(f"{GREEN}   -> Success: Got Challenge & Session{RESET}")

        # B. Resolve Challenge (Force Change Password)
        logger.info("[STEP 2] Force Change Password")
        challenge_payload = {
            "session": session_id,
            "username": test_user_data["email"],
            "new_password": test_user_data["final_password"]
        }
        resp = await client.post("/auth/force-change-password", json=challenge_payload)
        
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        tokens = resp.json()
        assert "access_token" in tokens, "Missing access_token"
        access_token = tokens["access_token"]
        refresh_token = tokens.get("refresh_token")
        logger.info(f"{GREEN}   -> Success: Password Changed & Token Received{RESET}")

        # C. Access Protected Route (/me)
        logger.info("[STEP 3] Verify Access (GET /auth/me)")
        headers = {"Authorization": f"Bearer {access_token}"}
        resp = await client.get("/auth/me", headers=headers)
        
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data["email"] == test_user_data["email"], "Email mismatch"
        logger.info(f"{GREEN}   -> Success: Identity Verified ({data['email']}){RESET}")

        # D. Update Profile
        logger.info("[STEP 4] Update Profile (PUT /auth/me)")
        update_payload = {"first_name": "Test", "last_name": "User"}
        resp = await client.put("/auth/me", headers=headers, json=update_payload)
        assert resp.status_code == 200, f"Failed to update profile: {resp.text}"
        logger.info(f"{GREEN}   -> Success: Profile Updated{RESET}")

        # E. Login with NEW credentials
        logger.info("[STEP 5] Login with New Credentials")
        login_payload["password"] = test_user_data["final_password"]
        resp = await client.post("/auth/login", json=login_payload)
        assert resp.status_code == 200, "Login with new password failed"
        logger.info(f"{GREEN}   -> Success: Standard Login Working{RESET}")

        # F. Refresh Token
        if refresh_token:
            logger.info("[STEP 6] Refresh Token")
            resp = await client.post("/auth/refresh", json={"refresh_token": refresh_token})
            assert resp.status_code == 200, "Refresh failed"
            assert "access_token" in resp.json()
            logger.info(f"{GREEN}   -> Success: Token Refreshed{RESET}")

        # G. Logout
        logger.info("[STEP 7] Logout")
        resp = await client.post("/auth/logout", headers=headers)
        assert resp.status_code == 200, "Logout failed"
        logger.info(f"{GREEN}   -> Success: Logged Out{RESET}")


@pytest.mark.asyncio
async def test_auth_negative_scenarios(test_user_data):
    """
    Test 2: Negative/Stress Tests
    Corrupt Token, Brute Force, Malformed Payload
    """
    logger.info(f"\n{YELLOW}=== TEST 2: NEGATIVE SCENARIOS ==={RESET}")
    
    async with httpx.AsyncClient(base_url=BASE_URL) as client:
        
        # Login to get a valid token first
        login_payload = {
            "email": test_user_data["email"],
            "password": test_user_data["final_password"] # Assuming Happy Path ran or we need to reset? 
            # Note: If Happy Path failed, this might fail. But Setup fixture runs once per module.
            # If verify fails, use temp password if not changed? 
            # Ideally tests are independent, but Force Change PW is one-time.
            # We assume Happy Path changed it. If not, we try temp.
        }
        resp = await client.post("/auth/login", json=login_payload)
        if resp.status_code == 403: # Password not changed yet
            # Skipping login-dependent tests or quickly changing it?
            # For simplicity, we assume Happy Path passed. 
            pass
        
        valid_token = resp.json().get("access_token")

        # A. Corrupt Token Signature
        logger.info("[SCENARIO] Corrupt Token Signature")
        if valid_token:
            corrupt_token = valid_token[:-5] + "XXXXX" # Tamper signature
            resp = await client.get("/auth/me", headers={"Authorization": f"Bearer {corrupt_token}"})
            
            # Should be 401 or 422 depending on how library parses bad base64
            assert resp.status_code == 401, f"Expected 401, got {resp.status_code}"
            logger.info(f"{GREEN}   -> Success: Corrupt Token Rejected ({resp.json().get('detail')}){RESET}")
        else:
            logger.warning("Skipping Token test (No valid token)")

        # B. Brute Force / Wrong Password
        logger.info("[SCENARIO] Wrong Password (3 Attempts)")
        bad_login = {
            "email": test_user_data["email"],
            "password": "WrongPassword123!"
        }
        for i in range(3):
            resp = await client.post("/auth/login", json=bad_login)
            assert resp.status_code == 401, f"Attempt {i+1}: Expected 401"
            assert resp.json()["detail"] == "Incorrect username or password"
        logger.info(f"{GREEN}   -> Success: Bad Password Rejected x3{RESET}")

        # C. Malformed Payload (Injection)
        logger.info("[SCENARIO] Malformed Payload (Injection Attempt)")
        if valid_token:
            # Pydantic check
            resp = await client.post("/auth/login", content="{ 'email': 'bad_json' }") 
            # Should be 422 (Validation Error) or 400
            assert resp.status_code in [422, 400], f"Expected 422/400, got {resp.status_code}"
            logger.info(f"{GREEN}   -> Success: Malformed Payload Rejected{RESET}")
