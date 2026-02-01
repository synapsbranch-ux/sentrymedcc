from sqlalchemy import create_engine, text
from app.core.config import settings

def check_billing_enums():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        targets = ['patient_invoice_status', 'payment_method']
        for t in targets:
            try:
                res = conn.execute(text(f"SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_enum.enumtypid = pg_type.oid WHERE pg_type.typname = '{t}'"))
                print(f"{t}: {[r[0] for r in res]}")
            except:
                print(f"{t}: Error or not found")

if __name__ == "__main__":
    check_billing_enums()
