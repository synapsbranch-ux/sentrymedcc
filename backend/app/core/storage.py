from abc import ABC, abstractmethod
import os
from typing import Optional
import boto3
from botocore.exceptions import ClientError

class StorageBackend(ABC):
    @abstractmethod
    def save(self, path: str, content: bytes) -> str: ...
    
    @abstractmethod
    def get(self, path: str) -> bytes: ...
    
    @abstractmethod
    def delete(self, path: str) -> bool: ...

class LocalStorage(StorageBackend):
    def __init__(self, base_path: str = "./storage"):
        self.base_path = base_path
    
    def save(self, path: str, content: bytes) -> str:
        full_path = os.path.join(self.base_path, path)
        os.makedirs(os.path.dirname(full_path), exist_ok=True)
        with open(full_path, 'wb') as f:
            f.write(content)
        return full_path

    def get(self, path: str) -> bytes:
        # If path is absolute (returned by save), use it; else join with base
        full_path = path if os.path.isabs(path) else os.path.join(self.base_path, path)
        with open(full_path, 'rb') as f:
            return f.read()

    def delete(self, path: str) -> bool:
        full_path = path if os.path.isabs(path) else os.path.join(self.base_path, path)
        if os.path.exists(full_path):
            os.remove(full_path)
            return True
        return False

class S3Storage(StorageBackend):
    def __init__(self, bucket_name: str, region_name: str = "us-east-1"):
        self.bucket_name = bucket_name
        self.s3_client = boto3.client('s3', region_name=region_name)
    
    def save(self, path: str, content: bytes) -> str:
        self.s3_client.put_object(Bucket=self.bucket_name, Key=path, Body=content)
        return path # For S3, the key is the path

    def get(self, path: str) -> bytes:
        try:
            response = self.s3_client.get_object(Bucket=self.bucket_name, Key=path)
            return response['Body'].read()
        except ClientError:
            raise FileNotFoundError(f"File not found in S3: {path}")

    def delete(self, path: str) -> bool:
        try:
            self.s3_client.delete_object(Bucket=self.bucket_name, Key=path)
            return True
        except ClientError:
            return False

def get_storage() -> StorageBackend:
    # Factory to return appropriate storage based on env
    storage_type = os.getenv("STORAGE_TYPE", "local").lower()
    if storage_type == "s3":
        return S3Storage(
            bucket_name=os.getenv("S3_BUCKET_NAME", "sentrymed-docs"),
            region_name=os.getenv("AWS_REGION", "us-east-1")
        )
    return LocalStorage(base_path=os.getenv("STORAGE_PATH", "./storage"))
