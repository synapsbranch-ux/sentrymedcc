from fastapi import HTTPException
from sqlmodel import Session, select, func
from uuid import uuid4, UUID
from app.models.tenant import Tenant, Institution, UserInstitution
from app.models.user import SysUser, Role
from app.schemas.tenant import TenantCreate, TenantUpdate, TenantStatus, SubscriptionPlan
from app.services.auth_srv import auth_service
from app.core.security import get_password_hash
from app.models.auth import Token
from datetime import datetime, timedelta

class TenantService:
    def create_tenant_full(self, session: Session, data: TenantCreate) -> Tenant:
        """
        Transactional Onboarding of a new Tenant.
        Sequence:
        1. Check Slug uniqueness.
        2. Create Tenant.
        3. Create Default Institution.
        4. Create Admin User (SysUser).
        5. Link Admin to Institution.
        6. Commit.
        """
        # 1. Slug Check
        existing = session.exec(select(Tenant).where(Tenant.slug == data.slug)).first()
        if existing:
            raise HTTPException(status_code=400, detail="Tenant slug already exists")

        # 2. Admin Email Check
        # We check locally first. 
        existing_user = session.exec(select(SysUser).where(SysUser.email == data.admin_email)).first()
        if existing_user:
            raise HTTPException(status_code=400, detail="Admin email already registered as system user")

        try:
            # --- START TRANSACTION ---
            # 2. Create Tenant
            new_tenant = Tenant(
                name=data.name,
                slug=data.slug,
                status="active",
                subscription_id=data.plan_id, # Simplified mapping
                settings=data.settings or {}
            )
            session.add(new_tenant)
            session.flush() # Get ID

            # 3. Create Institution (Main Campus)
            main_inst = Institution(
                name=f"{data.name} Main Campus",
                tenant_id=new_tenant.id
            )
            session.add(main_inst)
            session.flush() # Get ID

            # 4. Create SysUser (Admin)
            # Fetch Role ID for TENANT_ADMIN
            role = session.exec(select(Role).where(Role.code == "TENANT_ADMIN")).first()
            if not role:
                 raise HTTPException(status_code=500, detail="System Role TENANT_ADMIN missing")

            new_admin = SysUser(
                email=data.admin_email,
                password_hash=get_password_hash(data.admin_password),
                role_id=role.id,
                is_active=True,
                permissions_override={} 
            )
            session.add(new_admin)
            session.flush()

            # 5. Link User -> Inst
            link = UserInstitution(
                user_id=new_admin.id,
                institution_id=main_inst.id,
                is_primary=True
            )
            session.add(link)

            # 6. Create in Cognito (Auth Provider)
            # We do this before commit. If it fails, we rollback DB.
            # If DB commit fails later, we might have an orphan in Cognito, but that's better than vice versa.
            try:
                auth_service.admin_create_user(data.admin_email, data.admin_password)
                # Auto-confirm the password so they can login immediately
                auth_service.admin_set_user_password(data.admin_email, data.admin_password, permanent=True)
            except HTTPException as e:
                if e.status_code == 409:
                    # User already exists in Cognito. 
                    # We might want to link them? OR fail?
                    # For now, let's assume if they exist in Cognito but not DB (checked above), we might just need to set password?
                    # But safest is to fail or warn. 
                    # Let's try to just set the password if they exist, to sync them.
                    print(f"User {data.admin_email} exists in Cognito. Syncing password.")
                    auth_service.admin_set_user_password(data.admin_email, data.admin_password, permanent=True)
                else:
                    raise e

            session.commit()
            session.refresh(new_tenant)
            # --- END TRANSACTION ---
            
            return new_tenant

        except Exception as e:
            session.rollback()
            # Log error ideally
            raise HTTPException(status_code=400, detail=f"Tenant Onboarding Failed: {str(e)}")

    def list_tenants(self, session: Session, skip: int = 0, limit: int = 100):
        from app.schemas.tenant import TenantRead
        tenants = session.exec(select(Tenant).offset(skip).limit(limit)).all()
        results = []
        for t in tenants:
            t_read = TenantRead.model_validate(t)
            t_read.admin_email = self._get_tenant_admin_email(session, t.id)
            results.append(t_read)
        return results

    def _get_tenant_admin_email(self, session: Session, tenant_id: UUID) -> str | None:
        inst = session.exec(select(Institution).where(Institution.tenant_id == tenant_id)).first()
        if not inst: return None
        # Role is on SysUser, not UserInstitution - fix the join
        statement = (
            select(SysUser.email)
            .join(UserInstitution, SysUser.id == UserInstitution.user_id)
            .join(Role, SysUser.role_id == Role.id)
            .where(UserInstitution.institution_id == inst.id)
            .where(Role.code == "TENANT_ADMIN")
        )
        return session.exec(statement).first()

    def _get_tenant_admin_user(self, session: Session, tenant_id: UUID) -> SysUser | None:
        inst = session.exec(select(Institution).where(Institution.tenant_id == tenant_id)).first()
        if not inst: return None
        # Role is on SysUser, not UserInstitution - fix the join
        statement = (
            select(SysUser)
            .join(UserInstitution, SysUser.id == UserInstitution.user_id)
            .join(Role, SysUser.role_id == Role.id)
            .where(UserInstitution.institution_id == inst.id)
            .where(Role.code == "TENANT_ADMIN")
        )
        return session.exec(statement).first()

    def get_tenant_by_id(self, session: Session, tenant_id: UUID) -> Tenant:
        tenant = session.get(Tenant, tenant_id)
        if not tenant:
            raise HTTPException(status_code=404, detail="Tenant not found")
        return tenant

    def toggle_tenant_status(self, session: Session, tenant_id: UUID, status: TenantStatus) -> Tenant:
        tenant = self.get_tenant_by_id(session, tenant_id)
        tenant.status = status.value
        session.add(tenant)
        session.commit()
        session.refresh(tenant)
        return tenant

    def update_subscription(self, session: Session, tenant_id: UUID, plan: SubscriptionPlan) -> Tenant:
        tenant = self.get_tenant_by_id(session, tenant_id)
        
        # Auto-calculate dates
        start_date = datetime.utcnow()
        if plan == SubscriptionPlan.MONTHLY:
            end_date = start_date + timedelta(days=30)
        elif plan == SubscriptionPlan.QUARTERLY:
            end_date = start_date + timedelta(days=90)
        elif plan == SubscriptionPlan.YEARLY:
            end_date = start_date + timedelta(days=365)
        elif plan == SubscriptionPlan.TEN_YEAR:
            end_date = start_date + timedelta(days=3650)
        else:
            # Fallback or default
            end_date = start_date + timedelta(days=30)

        tenant.subscription_id = plan.value
        tenant.subscription_start_date = start_date
        tenant.subscription_end_date = end_date
        
        # Update settings
        if not tenant.settings:
            tenant.settings = {}
        tenant.settings["current_plan"] = plan.value
        
        session.add(tenant)
        session.commit()
        session.refresh(tenant)
        return tenant

    def reset_admin_password(self, session: Session, tenant_id: UUID) -> dict:
        """
        Emergency reset for the *first* admin of the tenant.
        """
        # Use the helper method for consistency
        admin = self._get_tenant_admin_user(session, tenant_id)
        
        if not admin:
            # Fallback: Try to find ANY admin for this tenant? Or create one?
            # For now, strict 404 is appropriate if data is corrupted, but let's log it.
            # Maybe the tenant has no institution?
            inst = session.exec(select(Institution).where(Institution.tenant_id == tenant_id)).first()
            if not inst:
                 raise HTTPException(status_code=404, detail="Tenant configuration error: No Main Campus found")
            
            raise HTTPException(status_code=404, detail="No Tenant Admin user found for this tenant")

        # Call Auth Service (Real)
        import secrets
        import string
        alphabet = string.ascii_letters + string.digits + "!@#$%^&*"
        temp_password = ''.join(secrets.choice(alphabet) for i in range(12)) + "Aa1!"
        
        try:
            auth_service.admin_set_user_password(admin.email, temp_password, permanent=False)
        except HTTPException as e:
            if e.status_code == 404:
                # User missing in Cognito but exists in DB (Self-Healing)
                print(f"User {admin.email} missing in Cognito. Re-creating...")
                auth_service.admin_create_user(admin.email, temp_password)
            else:
                raise e
        
        return {"status": "password_reset_success", "email": admin.email, "temporary_password": temp_password}

    def get_stats_global(self, session: Session) -> dict:
        total = session.exec(select(func.count(Tenant.id))).one()
        active = session.exec(select(func.count(Tenant.id)).where(Tenant.status == "active")).one()
        suspended = session.exec(select(func.count(Tenant.id)).where(Tenant.status != "active")).one()
        return {
            "total_tenants": total,
            "active_tenants": active,
            "suspended_tenants": suspended
        }

    def update_tenant(self, session: Session, tenant_id: UUID, data: TenantUpdate) -> Tenant:
        tenant = self.get_tenant_by_id(session, tenant_id)
        
        if data.name is not None:
            tenant.name = data.name
        if data.status is not None:
             tenant.status = data.status.value
        if data.subscription_id is not None:
            tenant.subscription_id = data.subscription_id
        if data.subscription_start_date is not None:
            tenant.subscription_start_date = data.subscription_start_date
        if data.subscription_end_date is not None:
            tenant.subscription_end_date = data.subscription_end_date
        if data.settings is not None:
            # Deep merge or replace? Replace is simpler and expected for Update
            tenant.settings = data.settings
        
        if data.slug is not None and data.slug != tenant.slug:
             existing = session.exec(select(Tenant).where(Tenant.slug == data.slug)).first()
             if existing:
                 raise HTTPException(status_code=400, detail="Tenant slug already exists")
             tenant.slug = data.slug

        if data.admin_email is not None:
             admin_user = self._get_tenant_admin_user(session, tenant_id)
             if admin_user:
                 # Check if email is taken by another user?
                 existing_user = session.exec(select(SysUser).where(SysUser.email == data.admin_email)).first()
                 if existing_user and existing_user.id != admin_user.id:
                      raise HTTPException(status_code=400, detail="Email already in use")
                 admin_user.email = data.admin_email
                 session.add(admin_user)
        
        session.add(tenant)
        session.commit()
        session.refresh(tenant)
        return tenant

    def update_branding(self, session: Session, tenant_id: UUID, branding: dict) -> Tenant:
        """
        Updates the branding settings for a tenant.
        Merges with existing branding settings.
        """
        tenant = self.get_tenant_by_id(session, tenant_id)
        
        if not tenant.settings:
            tenant.settings = {}
        
        # Ensure branding dict exists
        current_settings = dict(tenant.settings) # Copy to avoid mutation issues
        if "branding" not in current_settings:
            current_settings["branding"] = {}
            
        # Merge new branding
        current_settings["branding"].update(branding)
        
        tenant.settings = current_settings
        session.add(tenant)
        session.commit()
        session.refresh(tenant)
        return tenant

tenant_service = TenantService()
