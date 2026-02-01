from sqlalchemy import create_engine, text
from app.core.config import settings

def get_enum():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        try:
            res = conn.execute(text("SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_enum.enumtypid = pg_type.oid WHERE pg_type.typname = 'history_type'"))
            print(f"VALUES: {[r[0] for r in res]}")
        except Exception as e:
            print(e)

if __name__ == "__main__":
    get_enum()
