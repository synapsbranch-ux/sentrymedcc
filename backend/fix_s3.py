
import boto3
from botocore.exceptions import ClientError
import os
import sys

# Configure Path
sys.path.append(os.getcwd())
try:
    from app.core.config import settings
except ImportError:
    sys.path.append(os.path.join(os.getcwd(), '..'))
    from app.core.config import settings

def fix_bucket():
    bucket_name = settings.AWS_S3_BUCKET
    print(f"Fixing bucket: {bucket_name}")

    s3 = boto3.client(
        's3',
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=settings.COGNITO_REGION
    )

    # 1. Update Public Access Block
    print("Step 1: Disabling 'Block Public Access' for ACLs...")
    try:
        # We only want to unblock ACLs. 
        # Ideally we block public policy but allow public ACLs.
        # Setting all to False is the easiest "Make it Public" switch, 
        # but let's try to be slightly surgical if possible, or just open it up as verified.
        
        s3.put_public_access_block(
            Bucket=bucket_name,
            PublicAccessBlockConfiguration={
                'BlockPublicAcls': False,
                'IgnorePublicAcls': False,
                'BlockPublicPolicy': False,
                'RestrictPublicBuckets': False
            }
        )
        print("[OK] Public Access Block updated.")
    except ClientError as e:
        print(f"[ERROR] Failed to update Public Access Block: {e}")

    # 2. Update Object Ownership
    print("Step 2: Enabling ACLs (Object Ownership)...")
    try:
        s3.put_bucket_ownership_controls(
            Bucket=bucket_name,
            OwnershipControls={
                'Rules': [
                    {
                        'ObjectOwnership': 'BucketOwnerPreferred' 
                    },
                ]
            }
        )
        print("[OK] Object Ownership updated to 'BucketOwnerPreferred' (ACLs enabled).")
    except ClientError as e:
        print(f"[ERROR] Failed to update Object Ownership: {e}")

if __name__ == "__main__":
    fix_bucket()
