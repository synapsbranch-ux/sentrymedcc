
import sys
import os
import requests
import time

# Ensure valid import paths
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

BASE_URL = "http://localhost:8000"
TENANT_SLUG = "tenant-a"
ADMIN_EMAIL = "admin_a@sentrymed.cc"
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

def verify_module_2():
    print("--- ⚔️  Verifying Module 2: User Management ⚔️  ---")
    
    # 1. Login as Tenant Admin
    print(f"\n[Step 1] Login as Tenant Admin ({ADMIN_EMAIL})...")
    token = get_token(ADMIN_EMAIL, TEST_PASSWORD)
    headers = {"Authorization": f"Bearer {token}", "X-Tenant-Slug": TENANT_SLUG}
    print("✅ Login Success.")

    # 2. List Users (Should see admin_a + others)
    print("\n[Step 2] Listing Users in Tenant...")
    resp = requests.get(f"{BASE_URL}/api/v1/users/", headers=headers)
    if resp.status_code == 200:
        users = resp.json()
        print(f"✅ Success. Found {len(users)} users.")
        emails = [u['email'] for u in users]
        print(f"   Users: {emails}")
        if ADMIN_EMAIL not in emails:
            print("❌ Error: Admin self not found in list.")
        
        # Verify strict isolation (should not see tenant-b users)
        if "doctor_b@sentrymed.cc" in emails:
            print("❌ CRITICAL FAIL: Tenant A Admin can see Tenant B Doctor!")
            sys.exit(1)
        else:
            print("✅ Isolation Verified: Tenant B users not visible.")
    else:
        print(f"❌ Failed to list users: {resp.status_code} - {resp.text}")
        sys.exit(1)

    # 3. Create New Staff (RECEPTIONIST)
    new_email = f"recept_{int(time.time())}@sentrymed.cc"
    print(f"\n[Step 3] Creating New Staff: {new_email}...")
    payload = {
        "email": new_email,
        "password": "Password123!",
        "role_code": "RECEPTIONIST",
        "first_name": "Front",
        "last_name": "Desk"
    }
    resp = requests.post(f"{BASE_URL}/api/v1/users/", headers=headers, json=payload)
    new_user_id = None
    if resp.status_code == 200:
        data = resp.json()
        new_user_id = data['id']
        print(f"✅ Created User ID: {new_user_id}")
    else:
        print(f"❌ Creation Failed: {resp.status_code} - {resp.text}")
        sys.exit(1)

    # 4. Update Permissions (Granular Override)
    print(f"\n[Step 4] Testing Permission Override for {new_email}...")
    perm_payload = {"permissions_override": {"dashboard:access": False}} # Revoke dash access
    resp = requests.put(f"{BASE_URL}/api/v1/users/{new_user_id}/permissions", headers=headers, json=perm_payload)
    if resp.status_code == 200:
        data = resp.json()
        if data.get('permissions_override') == {"dashboard:access": False}:
            print("✅ Permissions Updated.")
        else:
            print(f"❌ Permissions Update Mismatch: {data.get('permissions_override')}")
    else:
        print(f"❌ Permission Update Failed: {resp.status_code} - {resp.text}")


    # 5. Block User
    print(f"\n[Step 5] Blocking User {new_email}...")
    resp = requests.put(f"{BASE_URL}/api/v1/users/{new_user_id}/status", headers=headers, json={"is_active": False})
    if resp.status_code == 200:
        data = resp.json()
        if data['is_active'] is False:
             print("✅ User Blocked.")
        else:
             print("❌ User status did not change.")
    else:
        print(f"❌ Block Failed: {resp.status_code} - {resp.text}")

    print("\n🎉 Module 2 Verification Complete!")

if __name__ == "__main__":
    try:
        verify_module_2()
    except Exception as e:
        print(f"Unexpected Error: {e}")
