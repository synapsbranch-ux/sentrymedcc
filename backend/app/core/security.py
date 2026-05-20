import time
import requests
from datetime import datetime, timedelta
from jose import jwt, jwk
from jose.utils import base64url_decode
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.core.config import settings
from app.models.auth import TokenPayload

from passlib.context import CryptContext

LOCAL_TOKEN_ISSUER = "sentrymed-local-dev"

security = HTTPBearer()

# Password Hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_local_token(user_id: str, email: str, role_code: str, expires_minutes: int = 480) -> str:
    """Create a local HS256 JWT for dev mode when Cognito is unavailable."""
    expire = datetime.utcnow() + timedelta(minutes=expires_minutes)
    payload = {
        "sub": user_id,
        "email": email,
        "role": role_code,
        "iss": LOCAL_TOKEN_ISSUER,
        "exp": expire,
        "token_use": "access"
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")


# Cache for Cognito JWKS
_JWKS_CACHE = None

def get_cognito_jwks():
    global _JWKS_CACHE
    if _JWKS_CACHE is None:
        jwks_url = f"https://cognito-idp.{settings.COGNITO_REGION}.amazonaws.com/{settings.COGNITO_USER_POOL_ID}/.well-known/jwks.json"
        try:
            response = requests.get(jwks_url)
            response.raise_for_status()
            _JWKS_CACHE = response.json()["keys"]
        except Exception as e:
            print(f"Error fetching JWKS: {e}")
            raise HTTPException(status_code=500, detail="Could not verify authentication configuration")
    return _JWKS_CACHE

def verify_local_token(token: str) -> TokenPayload:
    """Verify a locally-issued HS256 JWT (dev mode fallback)."""
    try:
        claims = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        if claims.get("iss") != LOCAL_TOKEN_ISSUER:
            raise ValueError("Not a local token")
        return TokenPayload(
            sub=claims.get("sub"),
            email=claims.get("email"),
            cognito_username=claims.get("email"),
            role=claims.get("role", "user")
        )
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid local token")


def verify_token(token: str) -> TokenPayload:
    # Check if this is a local dev token (HS256)
    try:
        headers = jwt.get_unverified_header(token)
        if headers.get("alg") == "HS256":
            return verify_local_token(token)
    except Exception:
        pass

    keys = get_cognito_jwks()

    try:
        # Get the header to find the Key ID (kid)
        headers = jwt.get_unverified_header(token)
        kid = headers.get("kid")
        
        # Search for the key in JWKS
        key = next((k for k in keys if k["kid"] == kid), None)
        if not key:
             raise HTTPException(status_code=401, detail="Public key not found in JWK Set")
             
        # Construct the key
        public_key = jwk.construct(key)
        
        # Verify message signature, audience and issuer all at once using jose.jwt.decode
        # Note: python-jose might require dict key or PEM. `jwk.construct` returns a Key object.
        # simpler: pass the `key` dict to jwt.decode if supported, or use the constructed key.
        # python-jose decode matches against `aud` and `iss` if provided.
        
        message = jwt.decode(
            token,
            key, # Pass the raw JWK dict or constructed key. Python-jose accepts JWK dict.
            algorithms=["RS256"],
            audience=settings.COGNITO_CLIENT_ID,
            issuer=f"https://cognito-idp.{settings.COGNITO_REGION}.amazonaws.com/{settings.COGNITO_USER_POOL_ID}",
            options={
                "verify_signature": True,
                "verify_aud": True,
                "verify_iss": True,
                "verify_exp": True
            }
        )
        
        claims = message # decoded claims
        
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
    except jwt.ExpiredSignatureError:
         raise HTTPException(status_code=401, detail="Token is expired")
    except jwt.JWTError as e:
         raise HTTPException(status_code=401, detail=f"Token verification failed: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication error: {str(e)}")

# New Dependency to get the raw token AND payload
def get_current_user_and_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> tuple[TokenPayload, str]:
    token = credentials.credentials
    try:
        payload = verify_token(token)
        return payload, token
    except HTTPException as e:
        raise e
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> TokenPayload:
    return get_current_user_and_token(credentials)[0]
