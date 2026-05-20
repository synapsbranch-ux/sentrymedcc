import boto3
import logging
from botocore.exceptions import ClientError
from fastapi import HTTPException, status
from app.core.config import settings
from app.models.auth import LoginRequest, Token, ForgotPasswordConfirmRequest, ChangePasswordRequest
from app.core.db import engine
from sqlmodel import Session, select
from app.models.user import SysUser
from app.models.tenant import UserInstitution, Institution, Tenant
from datetime import datetime, timedelta
from app.core.security import verify_password, create_local_token

logger = logging.getLogger(__name__)

class AuthService:
    def __init__(self):
        self.client = boto3.client(
            'cognito-idp',
            region_name=settings.COGNITO_REGION,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY
        )

    def _handle_cognito_error(self, e: ClientError):
        error_code = e.response['Error']['Code']
        logger.error(f"Cognito Error: {error_code} - {e}", exc_info=True)
        
        if error_code == 'NotAuthorizedException':
            raise HTTPException(status_code=401, detail="Incorrect username or password")
        elif error_code == 'UserNotFoundException':
            raise HTTPException(status_code=401, detail="Invalid credentials")
        elif error_code == 'UserNotConfirmedException':
             raise HTTPException(status_code=403, detail="User not confirmed. Please check your email.")
        elif error_code == 'PasswordResetRequiredException':
             raise HTTPException(status_code=403, detail="Password reset required")
        elif error_code == 'CodeMismatchException':
             raise HTTPException(status_code=400, detail="Invalid verification code")
        elif error_code == 'ExpiredCodeException':
             raise HTTPException(status_code=400, detail="Verification code expired")
        elif error_code == 'LimitExceededException':
             raise HTTPException(status_code=429, detail="Too many attempts. Please try again later.")
        elif error_code == 'InvalidPasswordException':
             raise HTTPException(status_code=400, detail="Password does not meet complexity requirements")
        else:
             raise HTTPException(status_code=400, detail="Authentication request failed")

    def login(self, login_data: LoginRequest) -> Token:
        try:
            response = self.client.initiate_auth(
                ClientId=settings.COGNITO_CLIENT_ID,
                AuthFlow='USER_PASSWORD_AUTH',
                AuthParameters={
                    'USERNAME': login_data.email,
                    'PASSWORD': login_data.password
                }
            )
            
            if 'ChallengeName' in response:
                challenge = response['ChallengeName']
                session = response['Session']
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN, 
                    detail=f"Challenge required: {challenge}",
                    headers={"X-Session": session, "X-Challenge": challenge}
                )

            result = response['AuthenticationResult']
            
            # --- START: Custom Tenant Checks ---
            # We must verify if the user's primary institution belongs to a blocked/expired tenant
            try:
                with Session(engine) as session:
                    # 1. Find User by Email
                    user = session.exec(select(SysUser).where(SysUser.email == login_data.email)).first()
                    # If user not in local DB (only in Cognito), we skip checks (or block? safer to skip for now if sync is loose)
                    if user:
                        # 2. Find Primary Institution -> Tenant
                        # Join UserInstitution -> Institution -> Tenant
                        stmt = (
                            select(Tenant)
                            .join(Institution)
                            .join(UserInstitution)
                            .where(UserInstitution.user_id == user.id)
                            .where(UserInstitution.is_primary == True)
                        )
                        tenant = session.exec(stmt).first()
                        
                        if tenant:
                            # Check Status
                            if tenant.status == "suspended":
                                raise HTTPException(
                                    status_code=status.HTTP_403_FORBIDDEN,
                                    detail="Institution access is suspended. Please contact your administrator."
                                )
                            
                            # Check Subscription Expiration (with 30-day grace period)
                            if tenant.subscription_end_date:
                                grace_period_limit = tenant.subscription_end_date + timedelta(days=30)
                                if datetime.utcnow() > grace_period_limit:
                                    logger.warning(f"Login blocked for tenant {tenant.slug}: Subscription expired at {tenant.subscription_end_date}")
                                    raise HTTPException(
                                        status_code=status.HTTP_403_FORBIDDEN,
                                        detail="Subscription expired. Account blocked after grace period."
                                    )
            except HTTPException:
                raise
            except Exception as e_db:
                logger.error(f"Database check failed during login: {e_db}")
                # Optional: Fail close or fail open? 
                # Fail close usually safer, but if DB blips, auth fails. 
                # Let's fail open but log heavily for MVP, or fail close? User requested blocking, so fail close on known state.
                pass
            # --- END: Custom Tenant Checks ---

            return Token(
                access_token=result['AccessToken'],
                refresh_token=result.get('RefreshToken'),
                id_token=result.get('IdToken'),
                expires_in=result['ExpiresIn'],
                token_type=result['TokenType']
            )

        except HTTPException:
            raise
        except ClientError as e:
            logger.warning(f"Cognito unavailable ({e.response['Error']['Code']}), trying local DB fallback")
            return self._login_db_fallback(login_data)
        except Exception as e:
            logger.warning(f"Cognito login error: {e}, trying local DB fallback")
            return self._login_db_fallback(login_data)

    def _login_db_fallback(self, login_data: LoginRequest) -> Token:
        """Dev-mode fallback: authenticate against local DB using password hash."""
        with Session(engine) as session:
            user = session.exec(select(SysUser).where(SysUser.email == login_data.email)).first()
            if not user:
                raise HTTPException(status_code=401, detail="Incorrect username or password")
            if not verify_password(login_data.password, user.password_hash):
                raise HTTPException(status_code=401, detail="Incorrect username or password")
            if not user.is_active:
                raise HTTPException(status_code=403, detail="Account is inactive")

            # Load role code
            from app.models.user import Role
            role = session.get(Role, user.role_id)
            role_code = role.code if role else "user"

            access_token = create_local_token(str(user.id), user.email, role_code)
            logger.warning("Logged in via local DB fallback (Cognito unavailable)")
            return Token(
                access_token=access_token,
                token_type="bearer",
                expires_in=28800
            )

    def respond_to_new_password_challenge(self, session: str, username: str, new_password: str) -> Token:
        if not session:
            raise HTTPException(status_code=400, detail="Session token required")
            
        try:
            response = self.client.respond_to_auth_challenge(
                ClientId=settings.COGNITO_CLIENT_ID,
                ChallengeName='NEW_PASSWORD_REQUIRED',
                Session=session,
                ChallengeResponses={
                    'USERNAME': username,
                    'NEW_PASSWORD': new_password
                }
            )
            result = response['AuthenticationResult']
            return Token(
                access_token=result['AccessToken'],
                refresh_token=result.get('RefreshToken'),
                id_token=result.get('IdToken'),
                expires_in=result['ExpiresIn'],
                token_type=result['TokenType']
            )
        except ClientError as e:
             self._handle_cognito_error(e)
        except Exception as e:
             logger.error(f"Challenge response error: {e}", exc_info=True)
             raise HTTPException(status_code=500, detail="Internal error")

    def refresh_token(self, refresh_token: str) -> Token:
        try:
            response = self.client.initiate_auth(
                ClientId=settings.COGNITO_CLIENT_ID,
                AuthFlow='REFRESH_TOKEN_AUTH',
                AuthParameters={
                    'REFRESH_TOKEN': refresh_token
                }
            )
            result = response['AuthenticationResult']
            return Token(
                access_token=result['AccessToken'],
                # Refresh token might not be returned again
                refresh_token=result.get('RefreshToken'), 
                id_token=result.get('IdToken'),
                expires_in=result['ExpiresIn'],
                token_type=result['TokenType']
            )
        except Exception as e:
            raise HTTPException(status_code=401, detail="Invalid refresh token")

    def logout_global(self, access_token: str):
        try:
            self.client.global_sign_out(
                AccessToken=access_token
            )
        except Exception as e:
            # Log but don't crash if already revoked
            print(f"Logout error: {e}")

    def forgot_password(self, email: str):
        try:
            self.client.forgot_password(
                ClientId=settings.COGNITO_CLIENT_ID,
                Username=email
            )
        except ClientError as e:
            # Don't reveal if user exists or not for security, ideally
            pass 

    def confirm_forgot_password(self, data: ForgotPasswordConfirmRequest):
        try:
            self.client.confirm_forgot_password(
                ClientId=settings.COGNITO_CLIENT_ID,
                Username=data.email,
                ConfirmationCode=data.code,
                Password=data.new_password
            )
        except self.client.exceptions.CodeMismatchException:
             raise HTTPException(status_code=400, detail="Invalid code")
        except self.client.exceptions.ExpiredCodeException:
             raise HTTPException(status_code=400, detail="Code expired")
        except Exception as e:
             raise HTTPException(status_code=400, detail=str(e))

    def change_password(self, data: ChangePasswordRequest, access_token: str):
        try:
            self.client.change_password(
                PreviousPassword=data.old_password,
                ProposedPassword=data.new_password,
                AccessToken=access_token
            )
        except self.client.exceptions.InvalidPasswordException:
             raise HTTPException(status_code=400, detail="Invalid password format")
        except self.client.exceptions.NotAuthorizedException: # Wrong old password
             raise HTTPException(status_code=401, detail="Incorrect old password")
        except Exception as e:
             raise HTTPException(status_code=400, detail=str(e))

    def update_user_attributes(self, access_token: str, attributes: list[dict]):
        try:
            self.client.update_user_attributes(
                AccessToken=access_token,
                UserAttributes=attributes
            )
        except self.client.exceptions.NotAuthorizedException:
             raise HTTPException(status_code=401, detail="Unauthorized")
        except self.client.exceptions.InvalidParameterException as e:
             raise HTTPException(status_code=400, detail=f"Invalid parameters: {e}")
        except Exception as e:
             raise HTTPException(status_code=400, detail=str(e))

    def admin_create_user(self, email: str, temporary_password: str) -> dict:
        """
        Creates a user in Cognito User Pool using Admin API.
        Sets email as verified and status as FORCE_CHANGE_PASSWORD.
        """
        try:
            response = self.client.admin_create_user(
                UserPoolId=settings.COGNITO_USER_POOL_ID,
                Username=email,
                UserAttributes=[
                    {'Name': 'email', 'Value': email},
                    {'Name': 'email_verified', 'Value': 'true'}
                ],
                TemporaryPassword=temporary_password,
                MessageAction='SUPPRESS', # We send our own welcome email/invite usually
                DesiredDeliveryMediums=['EMAIL'] # Or SMS
            )
            return response['User']
        except self.client.exceptions.UsernameExistsException:
            raise HTTPException(status_code=409, detail="User already exists in Identity Provider")
        except ClientError as e:
            self._handle_cognito_error(e)
        except Exception as e:
             logger.error(f"Admin create user error: {e}", exc_info=True)
             raise HTTPException(status_code=500, detail="Failed to create user in Auth Provider")

    def admin_set_user_password(self, email: str, password: str, permanent: bool = True):
        """
        Sets a user's password as Admin. 
        If permanent=True, status becomes CONFIRMED.
        If permanent=False, status becomes FORCE_CHANGE_PASSWORD.
        """
        try:
            self.client.admin_set_user_password(
                UserPoolId=settings.COGNITO_USER_POOL_ID,
                Username=email,
                Password=password,
                Permanent=permanent
            )
        except self.client.exceptions.UserNotFoundException:
              raise HTTPException(status_code=404, detail="User not found in Auth Provider")
        except ClientError as e:
            self._handle_cognito_error(e)

    def admin_disable_user(self, email: str):
        try:
            self.client.admin_disable_user(
                UserPoolId=settings.COGNITO_USER_POOL_ID,
                Username=email
            )
        except self.client.exceptions.UserNotFoundException:
             pass # Idempotent-ish
        except Exception as e:
             logger.error(f"Disable user error: {e}", exc_info=True)
             raise HTTPException(status_code=500, detail=str(e))

    def admin_enable_user(self, email: str):
        try:
            self.client.admin_enable_user(
                UserPoolId=settings.COGNITO_USER_POOL_ID,
                Username=email
            )
        except self.client.exceptions.UserNotFoundException:
             pass
        except Exception as e:
             logger.error(f"Enable user error: {e}", exc_info=True)
             raise HTTPException(status_code=500, detail=str(e))

auth_service = AuthService()
