from sqlalchemy import create_engine, text
from app.core.config import settings

def deep_inspect():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        res = conn.execute(text("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='patients';"))
        rows = res.fetchall()
        print("ALL COLUMNS IN PATIENTS:")
        for row in rows:
            print(f" - {row[0]} ({row[1]})")

if __name__ == "__main__":
    deep_inspect()
