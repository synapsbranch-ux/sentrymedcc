
import sys
import os
import requests
import uuid

# Ensure valid import paths
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

BASE_URL = "http://localhost:8000"
SUPER_ADMIN_EMAIL = "super_admin@sentrymed.cc"
TEST_PASSWORD = "TestPassword123!"

def get_token(email, password):
    print(f"Attempting login for {email}...")
    try:
        resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json={"email": email, "password": password})
        if resp.status_code != 200:
            print(f"❌ Login Failed for {email}: {resp.status_code} - {resp.text}")
            sys.exit(1)
        return resp.json()["access_token"]
    except requests.exceptions.ConnectionError:
        print(f"❌ Connection Error: Is the backend running at {BASE_URL}?")
        sys.exit(1)

def verify_module_3():
    print("--- 🌍 Verifying Module 3: SaaS Admin (Tenants) 🌍 ---")
    
    # 1. Login as Super Admin (Should bypass tenant check)
    print(f"\n[Step 1] Login as Super Admin ({SUPER_ADMIN_EMAIL})...")
    token = get_token(SUPER_ADMIN_EMAIL, TEST_PASSWORD)
    headers = {"Authorization": f"Bearer {token}"} # No Tenant Header needed
    print("✅ Login Success.")

    # 2. List Tenants
    print("\n[Step 2] Listing Tenants...")
    resp = requests.get(f"{BASE_URL}/api/v1/tenants/", headers=headers)
    if resp.status_code == 200:
        tenants = resp.json()
        print(f"✅ Success. Found {len(tenants)} tenants.")
        # Ensure 'tenant-a' and 'tenant-b' are there
    else:
        print(f"❌ Failed to list tenants: {resp.status_code} - {resp.text}")
        sys.exit(1)

    # 3. Create New Tenant (Atomic Transaction)
    new_slug = f"new-hosp-{uuid.uuid4().hex[:6]}"
    admin_email = f"admin-{new_slug}@demo.cc"
    print(f"\n[Step 3] Creating New Tenant: {new_slug}...")
    payload = {
        "name": "New General Hospital",
        "slug": new_slug,
        "admin_email": admin_email,
        "admin_name": "Dr. House",
        "admin_password": "NewPassword123!",
        "plan_id": "tier_pro"
    }
    
    resp = requests.post(f"{BASE_URL}/api/v1/tenants/", headers=headers, json=payload)
    new_id = None
    if resp.status_code == 200:
        data = resp.json()
        new_id = data['id']
        print(f"✅ Created Tenant ID: {new_id}")
        if data['slug'] == new_slug:
             print("✅ Slug matches.")
    else:
        print(f"❌ Creation Failed: {resp.status_code} - {resp.text}")
        sys.exit(1)

    # 4. Update Subscription
    print(f"\n[Step 4] Updating Subscription to 'tier_enterprise'...")
    resp = requests.put(f"{BASE_URL}/api/v1/tenants/{new_id}/subscription", headers=headers, json={"plan_id": "tier_enterprise"})
    if resp.status_code == 200:
        if resp.json().get('subscription_id') == "tier_enterprise":
             print("✅ Subscription Updated.")
        else:
             print("❌ Subscription mismatch in response.")
    else:
        print(f"❌ Update Failed: {resp.status_code} - {resp.text}")

    # 5. Block Tenant
    print(f"\n[Step 5] Blocking Tenant (Global Suspend)...")
    resp = requests.put(f"{BASE_URL}/api/v1/tenants/{new_id}/status", headers=headers, json={"status": "suspended"})
    if resp.status_code == 200:
        if resp.json().get('status') == "suspended":
             print("✅ Tenant Suspended.")
        else:
             print("❌ Status mismatch.")
    else:
        print(f"❌ Block Failed: {resp.status_code} - {resp.text}")

    print("\n🎉 Module 3 Verification Complete!")

if __name__ == "__main__":
    verify_module_3()
