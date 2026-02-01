import boto3
from fastapi import UploadFile, HTTPException
from app.core.config import settings
from uuid import UUID

class StorageService:
    def __init__(self):
        self.s3_client = boto3.client(
            's3',
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.COGNITO_REGION
        )
        self.bucket_name = settings.AWS_S3_BUCKET

    def upload_tenant_logo(self, tenant_id: UUID, file: UploadFile) -> str:
        """
        Uploads a tenant logo to S3 with public-read access.
        Returns the public URL of the uploaded image.
        """
        try:
            file_ext = file.filename.split('.')[-1] if '.' in file.filename else "png"
            key = f"tenant-logos/{tenant_id}/logo.{file_ext}"
            
            # Reset file pointer
            file.file.seek(0)
            
            self.s3_client.upload_fileobj(
                file.file, 
                self.bucket_name, 
                key, 
                ExtraArgs={
                    'ContentType': file.content_type,
                    'ACL': 'public-read' 
                }
            )
            
            # Construct Public URL
            # Note: This assumes standard AWS S3 URL format. 
            # If using CloudFront, this should be updated.
            url = f"https://{self.bucket_name}.s3.{settings.COGNITO_REGION}.amazonaws.com/{key}"
            return url
            
        except Exception as e:
            print(f"S3 Upload Error: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Failed to upload logo: {str(e)}")

storage_service = StorageService()
