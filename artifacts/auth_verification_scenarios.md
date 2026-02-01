# Auth Security Verification Scenarios

## Test 1: Forged Token Signature
**Goal**: Verify that a token with a modified signature is rejected.

**Scenario**:
1. Login to get a valid JWT.
2. Decode the JWT header and payload.
3. Modify the payload (e.g., change `role` to `admin`).
4. Re-sign the token with a *different* private key (or leave signature invalid).
5. Send to `GET /auth/me`.

**Expected Result**:
- Application parses header `kid`.
- Finds valid public key in JWKS cache.
- Tries to verify signature against the valid public key.
- Verification fails.
- Returns `401 Unauthorized` with detail "Signature verification failed" or "Authentication error".

## Test 2: Invalid Issuer/Audience
**Goal**: Verify strict checks for `iss` and `aud`.

**Scenario**:
1. Create a valid generic OIDC token from a different provider (e.g., Auth0 or another Cognito pool).
2. Send to `GET /auth/me`.

**Expected Result**:
- `security.py` checks `iss` claim.
- Mismatch vs `https://cognito-idp.{region}.amazonaws.com/{user_pool_id}`.
- Returns `401 Unauthorized` ("Invalid token issuer" or similar).

## Test 3: Force Change Password Flow
**Goal**: Verify the challenge response flow.

**Scenario**:
1. Admin creates a user with temporary password.
2. User calls `POST /auth/login` with temp password.
3. **Response**: `403 Forbidden` with header `X-Challenge: NEW_PASSWORD_REQUIRED` and `X-Session: <session_id>`.
4. User calls `POST /auth/force-change-password` with `{session: <session_id>, username: <email>, new_password: <new_pass>}`.
5. **Response**: `200 OK` with valid `access_token`.

## Test 4: Profile Update Validation
**Goal**: Ensure `UserUpdate` model usage.

**Scenario**:
1. Call `PUT /auth/me` with invalid body keys (e.g., `{"admin": true}`).
2. **Response**: `422 Unprocessable Entity` (FastAPI Pydantic validation) ignoring extra fields or rejecting them if strict. The critical part is that logic only extracts `first_name` and `last_name` from the validated model.

