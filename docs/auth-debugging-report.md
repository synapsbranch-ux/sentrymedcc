# Authentication & Login Flow Debugging Report

**Date:** January 30, 2026  
**Session Duration:** ~1 hour  
**Status:** ✅ RESOLVED

---

## Executive Summary

This document chronicles all bugs encountered while debugging the SentryMed Super Admin login flow. It serves as a reference to prevent future AI agents from repeating the same mistakes.

---

## Bug #1: CORS Preflight Failure (Trailing Slash)

### Symptom
```
OPTIONS /api/v1/auth/login HTTP/1.1 400 Bad Request
Access-Control-Allow-Origin header not present
```

### Root Cause
Pydantic V2's `AnyHttpUrl` automatically appends trailing slashes to URLs:
- **Configured:** `http://localhost:5173`
- **Parsed by Pydantic:** `http://localhost:5173/`
- **Browser sends:** `Origin: http://localhost:5173` (no trailing slash)

This mismatch causes CORS validation to fail.

### Fix Location
`backend/app/main.py`

### Solution
```python
# Before (broken)
allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS]

# After (fixed)
allow_origins=[str(origin).rstrip('/') for origin in settings.BACKEND_CORS_ORIGINS]
```

### Prevention
**Always strip trailing slashes from CORS origins** when using Pydantic V2 `AnyHttpUrl`.

---

## Bug #2: JWT Email Claim Not Present in Access Token

### Symptom
```
pydantic_core.ValidationError: email - Input should be a valid string, input_value=None
```

### Root Cause
Cognito's **Access Token** does NOT contain the `email` claim by default.  
Cognito's **ID Token** DOES contain the `email` claim.

The frontend was storing both tokens but using `access_token` for API authorization.

### Fix Locations
1. `backend/app/core/security.py` - Enhanced JWT claim extraction
2. `backend/app/models/auth.py` - Changed email validation
3. `frontend/sassadmin/src/lib/api.ts` - Token selection

### Solution

#### Backend: Enhanced JWT Claim Extraction
```python
# In security.py verify_token()
claims = message

# Try multiple sources for email (Cognito can put it in different claims)
email = claims.get("email")
if not email:
    # Try cognito:username if user was created with email as username
    cognito_username = claims.get("cognito:username") or claims.get("username")
    if cognito_username and "@" in str(cognito_username):
        email = cognito_username

return TokenPayload(
    sub=claims["sub"],
    email=email,
    cognito_username=claims.get("cognito:username") or claims.get("username"),
    role="user"
)
```

#### Backend: Relaxed Email Validation
```python
# In models/auth.py UserResponse
# Before
email: EmailStr  # Crashes if email is not valid format

# After
email: str  # Allows fallback values without crashing
```

#### Frontend: Use ID Token
```typescript
// In lib/api.ts request interceptor
// Before
const token = localStorage.getItem('access_token')

// After - Use id_token which contains email claim
const token = localStorage.getItem('id_token') || localStorage.getItem('access_token')
```

### Prevention
1. **Always use ID Token** for user profile information (email, name, etc.)
2. **Access Token** is for authorization scope only, not user attributes
3. **Never assume JWT claims exist** - always use `.get()` with fallbacks

---

## Bug #3: User Lookup by Wrong Identifier

### Symptom
```
GET /api/v1/tenants/ HTTP/1.1 404 Not Found
SELECT sys_users WHERE id = 'a4485468-c041-7077-1328-ee04b526e3ab' → 0 rows
```

### Root Cause
The code was looking up users by `current_user.sub` (Cognito UUID), but:
- **Cognito sub:** `a4485468-c041-7077-1328-ee04b526e3ab`
- **Database user.id:** `307ebb27-890e-41c3-9fab-cfcdf7bc272e`

These are **completely different UUIDs**. The Cognito sub is NOT the database primary key.

### Fix Location
`backend/app/api/deps.py`

### Solution
```python
# Before (broken) - Lookup by Cognito sub
user = session.get(SysUser, current_user.sub)

# After (fixed) - Lookup by email
email = current_user.email
if not email:
    raise HTTPException(status_code=401, detail="Email not found in token")

statement = select(SysUser).where(SysUser.email == email).options(joinedload(SysUser.role))
user = session.exec(statement).first()
```

### Prevention
1. **Never assume Cognito sub = Database ID**
2. **Store `cognito_sub` as a separate column** if you need to link them
3. **Use email as the canonical user identifier** for Cognito integrations

---

## Bug #4: Multiple Uvicorn Processes on Same Port

### Symptom
```
netstat -ano | findstr :8000
# Shows multiple LISTENING processes on port 8000
```

Backend health checks hang, connections fail.

### Root Cause
Previous uvicorn processes were not properly terminated, causing port conflicts.

### Solution
```powershell
# Kill all Python processes
taskkill /F /IM python.exe

# Verify port is free
netstat -ano | Select-String ":8000"

# Restart single instance
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Prevention
1. **Always check for existing processes** before starting servers
2. **Use explicit host binding** (`127.0.0.1` vs `0.0.0.0`)
3. **Monitor terminal output** for "Address already in use" errors

---

## Summary of Files Modified

| File | Change |
|------|--------|
| `backend/app/main.py` | Strip trailing slashes from CORS origins |
| `backend/app/core/security.py` | Enhanced JWT email claim extraction with fallbacks |
| `backend/app/models/auth.py` | Changed `UserResponse.email` from `EmailStr` to `str` |
| `backend/app/api/deps.py` | Lookup user by email instead of Cognito sub |
| `frontend/sassadmin/src/lib/api.ts` | Use `id_token` instead of `access_token` |

---

## Key Takeaways for Future AI Agents

1. **Cognito Access Token vs ID Token**
   - Access Token: Authorization scopes ONLY
   - ID Token: User profile info (email, name, etc.)

2. **Cognito Sub ≠ Database ID**
   - Never use Cognito sub as database primary key lookup
   - Use email or store cognito_sub as a separate column

3. **Pydantic V2 AnyHttpUrl Quirks**
   - Always `.rstrip('/')` when comparing URLs

4. **CORS Debugging**
   - Check browser Network tab → Preflight (OPTIONS) request
   - Verify `Access-Control-Allow-Origin` header in response

5. **Port Conflicts on Windows**
   - Use `netstat -ano | Select-String ":PORT"` to find conflicts
   - `taskkill /F /PID <pid>` to terminate specific processes

---

## Verification Checklist

- [x] Login POST returns 200 OK
- [x] `/auth/me` returns user profile with email
- [x] `/tenants/` returns tenant list for SUPER_ADMIN
- [x] Dashboard loads after login
- [x] No CORS errors in browser console
