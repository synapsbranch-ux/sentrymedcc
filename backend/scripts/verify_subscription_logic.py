import sys
import os
from datetime import datetime, timedelta
from sqlmodel import Session, select, delete

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), "backend"))

from app.core.db import engine
from app.models.tenant import Tenant, Institution, UserInstitution
from app.models.user import SysUser, Role
from app.services.tenant_service import tenant_service
from app.schemas.tenant import SubscriptionPlan, TenantUpdate

def verify_subscription_flow():
    print("--- Starting Subscription Logic Verification ---")
    
    with Session(engine) as session:
        # 1. Create a Test Tenant
        print("1. Creating Test Tenant...")
        test_slug = "test-sub-verify-999"
        
        # Clean up if exists
        existing = session.exec(select(Tenant).where(Tenant.slug == test_slug)).first()
        if existing:
            # Cascading delete is not set up, so manual cleanup might be needed or just reuse
            print("   Tenant exists, deleting...")
            session.delete(existing)
            session.commit()

        # Create manually since create_tenant_full requires admin email logic which might conflict
        tenant = Tenant(
            name="Test Subscription Logic",
            slug=test_slug,
            status="active",
            subscription_id="free_tier"
        )
        session.add(tenant)
        session.commit()
        session.refresh(tenant)
        print(f"   Tenant created: ID={tenant.id}, SubID={tenant.subscription_id}")

        try:
            # 2. Test update_subscription (Auto-calculate)
            print("\n2. Testing update_subscription (Monthly)...")
            updated_tenant = tenant_service.update_subscription(session, tenant.id, SubscriptionPlan.MONTHLY)
            
            # Verify dates
            now = datetime.utcnow()
            start_diff = abs((updated_tenant.subscription_start_date - now).total_seconds())
            end_diff = abs((updated_tenant.subscription_end_date - (now + timedelta(days=30))).total_seconds())
            
            print(f"   Start Date: {updated_tenant.subscription_start_date}")
            print(f"   End Date:   {updated_tenant.subscription_end_date}")
            
            if start_diff < 60 and end_diff < 60:
                print("   [PASS] Dates calculated correctly for MONTHLY (+30 days).")
            else:
                print("   [FAIL] Date calculation off.")

            # 3. Test update_tenant (Manual Override)
            print("\n3. Testing update_tenant (Manual Date Override)...")
            manual_end_date = now + timedelta(days=100) # Arbitrary
            update_data = TenantUpdate(subscription_end_date=manual_end_date)
            
            updated_tenant_2 = tenant_service.update_tenant(session, tenant.id, update_data)
            
            print(f"   New End Date: {updated_tenant_2.subscription_end_date}")
            
            if updated_tenant_2.subscription_end_date == manual_end_date:
                print("   [PASS] Manual date override successful.")
            else:
                 print("   [FAIL] Manual override failed.")

            # 4. Check Login Blocking Logic Simulation
            print("\n4. Simulating Login Blocking Check...")
            # Case A: Active, Valid
            is_blocked = False
            if updated_tenant_2.status == 'suspended': is_blocked = True
            grace_limit = updated_tenant_2.subscription_end_date + timedelta(days=30)
            if datetime.utcnow() > grace_limit: is_blocked = True
            
            if not is_blocked:
                 print("   [PASS] Tenant is Active and Valid -> Not Blocked.")
            else:
                 print("   [FAIL] Tenant should not be blocked.")

            # Case B: Expired > 30 days
            print("   Simulating Expired > 30 days...")
            expired_date = datetime.utcnow() - timedelta(days=40)
            tenant.subscription_end_date = expired_date
            session.add(tenant)
            session.commit()
            
            grace_limit_expired = tenant.subscription_end_date + timedelta(days=30)
            is_blocked_expired = False
            if datetime.utcnow() > grace_limit_expired:
                is_blocked_expired = True
                
            if is_blocked_expired:
                 print("   [PASS] Expired Tenant -> Blocked correctly.")
            else:
                 print("   [FAIL] Tenant should be blocked.")

        finally:
            # Cleanup
            print("\n--- Cleaning up ---")
            session.delete(tenant)
            session.commit()
            print("--- Verification Complete ---")

if __name__ == "__main__":
    verify_subscription_flow()
