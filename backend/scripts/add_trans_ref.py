from sqlalchemy import create_engine, text
from app.core.config import settings

def add_trans_ref():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        try:
            conn.execute(text("ALTER TABLE payments ADD COLUMN transaction_ref VARCHAR(100);"))
            conn.commit()
            print("Added 'transaction_ref' to payments.")
        except Exception as e:
            print(f"Skipped payments.transaction_ref: {e}")
            conn.rollback()

if __name__ == "__main__":
    add_trans_ref()
