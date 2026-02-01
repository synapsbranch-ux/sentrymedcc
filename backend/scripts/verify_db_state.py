import sys
import os

# Add backend directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from sqlalchemy import create_engine, inspect, text
from app.core.config import settings

def verify_db():
    print(f"Connecting to: {settings.DATABASE_URL.split('@')[1]}") # Hide credentials
    engine = create_engine(settings.DATABASE_URL)
    inspector = inspect(engine)

    # 1. Check UserInstitution
    if inspector.has_table("user_institutions"):
        print("[OK] Table 'user_institutions' exists.")
        columns = [c['name'] for c in inspector.get_columns("user_institutions")]
        print(f"   Columns: {columns}")
        
        # Verify foreign keys
        fks = inspector.get_foreign_keys("user_institutions")
        fk_tables = [fk['referred_table'] for fk in fks]
        print(f"   Foreign Keys point to: {fk_tables}")
    else:
        print("[FAIL] Table 'user_institutions' does NOT exist.")

    # 2. Check Tenants for 'settings' (added in python, maybe not in DB)
    if inspector.has_table("tenants"):
        columns = [c['name'] for c in inspector.get_columns("tenants")]
        if "settings" in columns:
            print("[OK] Column 'tenants.settings' exists.")
        else:
            print("[WARN] Column 'tenants.settings' MISSING in DB (Model has it, DB doesn't).")
            print(f"   Existing Columns: {columns}")
    
    # 3. Check for recent migration
    with engine.connect() as conn:
        result = conn.execute(text("SELECT version_num FROM alembic_version"))
        version = result.scalar()
        print(f"Current Alembic Revision: {version}")

if __name__ == "__main__":
    verify_db()
