import sys
import os
from sqlalchemy import text

# Add parent directory to path to import app modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.db import engine

def update_schema():
    print("Running schema update for Tenant Subscription dates...")
    
    with engine.connect() as connection:
        # Check if columns exist to avoid errors
        try:
            print("Checking/Adding subscription_start_date...")
            connection.execute(text("ALTER TABLE tenants ADD COLUMN IF NOT EXISTS subscription_start_date TIMESTAMP WITHOUT TIME ZONE;"))
            
            print("Checking/Adding subscription_end_date...")
            connection.execute(text("ALTER TABLE tenants ADD COLUMN IF NOT EXISTS subscription_end_date TIMESTAMP WITHOUT TIME ZONE;"))
            
            connection.commit()
            print("Schema update completed successfully.")
        except Exception as e:
            print(f"Error updating schema: {e}")
            connection.rollback()

if __name__ == "__main__":
    update_schema()
