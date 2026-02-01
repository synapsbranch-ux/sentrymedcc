from sqlalchemy import create_engine, text
from app.core.config import settings

def fix_db():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        print("Adding tenant_id to patients table...")
        try:
            conn.execute(text("ALTER TABLE patients ADD COLUMN tenant_id UUID;"))
            conn.commit()
            print("Successfully added tenant_id to patients.")
        except Exception as e:
            if "already exists" in str(e):
                print("tenant_id already exists in patients.")
            else:
                print(f"Error adding tenant_id: {e}")

if __name__ == "__main__":
    fix_db()
