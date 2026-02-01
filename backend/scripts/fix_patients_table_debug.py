from sqlalchemy import create_engine, text
from app.core.config import settings

def fix_db():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        print("Executing ALTER TABLE...")
        try:
            # Maybe try to see if it's there first in pg_attribute
            conn.execute(text("ALTER TABLE patients ADD COLUMN tenant_id UUID;"))
            conn.commit()
            print("Successfully added tenant_id.")
        except Exception as e:
            print(f"FAILED to add tenant_id: {e}")
            # Try to see if maybe there's a constraint or something
            try:
                # Refresh and check
                res = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='patients';"))
                cols = [r[0] for r in res]
                print(f"Current columns in DB: {cols}")
            except:
                pass

if __name__ == "__main__":
    fix_db()
