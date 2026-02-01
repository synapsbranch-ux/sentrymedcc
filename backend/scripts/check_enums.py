from sqlalchemy import create_engine, text
from app.core.config import settings

def get_enums():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        print("--- Appointments Status ---")
        try:
            # Try to guess enum name, usually table_col pattern or just col name
            # Inspection output said VARCHAR(10) ??? Wait, if it is VARCHAR it might not be an enum.
            # But earlier inspection showed VARCHAR(10). If it is VARCHAR, I can store strings.
            # Let's check constraints just in case.
             res = conn.execute(text("SELECT constraint_name, check_clause FROM information_schema.check_constraints"))
             for row in res:
                 if 'status' in row[1]:
                     print(row)
        except:
            pass
            
        # Also check pg_enum for any relevant types
        res = conn.execute(text("SELECT typname FROM pg_type JOIN pg_enum ON pg_enum.enumtypid = pg_type.oid GROUP BY typname"))
        print(f"ENUM TYPES: {[r[0] for r in res.fetchall()]}")

if __name__ == "__main__":
    get_enums()
