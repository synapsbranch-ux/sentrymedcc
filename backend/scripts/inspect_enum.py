from sqlalchemy import create_engine, text
from app.core.config import settings

def inspect_enum():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        res = conn.execute(text("SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_enum.enumtypid = pg_type.oid WHERE pg_type.typname = 'gender';"))
        rows = res.fetchall()
        print(f"GENDER ENUM VALUES: {[r[0] for r in rows]}")

if __name__ == "__main__":
    inspect_enum()
