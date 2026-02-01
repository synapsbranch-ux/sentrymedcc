
import boto3
from botocore.exceptions import ClientError
import os
import sys

# Add the current directory to sys.path so we can import app modules if needed
# But to be safe and standalone, let's just use os.environ or load .env directly if possible.
# Actually, better to reuse the app's config to be sure we are checking the exact same thing.
sys.path.append(os.getcwd())

try:
    from app.core.config import settings
except ImportError:
    # If run from backend dir
    sys.path.append(os.path.join(os.getcwd(), '..'))
    from app.core.config import settings

def check_bucket():
    print(f"Checking bucket: {settings.AWS_S3_BUCKET}")
    print(f"Region: {settings.COGNITO_REGION}") # Assuming this region usage is correct for S3 too from config

    s3 = boto3.client(
        's3',
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=settings.COGNITO_REGION
    )

    # 1. Check Existence
    try:
        s3.head_bucket(Bucket=settings.AWS_S3_BUCKET)
        print("[OK] Bucket exists and is accessible.")
    except ClientError as e:
        print(f"[ERROR] Could not access bucket: {e}")
        return

    # 2. Check Public Access Block
    try:
        pab = s3.get_public_access_block(Bucket=settings.AWS_S3_BUCKET)
        conf = pab.get('PublicAccessBlockConfiguration', {})
        print("\n--- Public Access Block Settings ---")
        print(f"BlockPublicAcls: {conf.get('BlockPublicAcls', 'False')} (Should be False for ACLs to work)")
        print(f"IgnorePublicAcls: {conf.get('IgnorePublicAcls', 'False')} (Should be False for ACLs to work)")
        print(f"BlockPublicPolicy: {conf.get('BlockPublicPolicy', 'False')}")
        print(f"RestrictPublicBuckets: {conf.get('RestrictPublicBuckets', 'False')}")
        
        if conf.get('BlockPublicAcls') is True or conf.get('IgnorePublicAcls') is True:
             print("\n[WARNING] Public ACLs are BLOCKED. You must turn off 'BlockPublicAcls' and 'IgnorePublicAcls' in AWS Console for this bucket.")
        else:
             print("\n[OK] Public ACLs seem allowed by Block Settings.")
             
    except ClientError as e:
        if e.response['Error']['Code'] == 'NoSuchPublicAccessBlockConfiguration':
             print("\n[OK] No Public Access Block configuration found (This usually means everything is allowed, or default).")
        else:
             print(f"\n[ERROR] Could not check Public Access Block: {e}")

    # 3. Check ACL Ownership
    try:
        acl = s3.get_bucket_ownership_controls(Bucket=settings.AWS_S3_BUCKET)
        rules = acl.get('OwnershipControls', {}).get('Rules', [])
        print("\n--- Object Ownership ---")
        for rule in rules:
            print(f"ObjectOwnership: {rule.get('ObjectOwnership')}")
            if rule.get('ObjectOwnership') == 'BucketOwnerEnforced':
                print("[WARNING] 'BucketOwnerEnforced' disables ACLs completely. You need 'BucketOwnerPreferred' or 'ObjectWriter'.")
    except ClientError as e:
        if e.response['Error']['Code'] == 'NoSuchBucketOwnershipControls':
             print("\n[INFO] No Ownership Controls found (Default behavior).")
        else:
             print(f"\n[ERROR] Could not check Ownership Controls: {e}")

if __name__ == "__main__":
    check_bucket()
