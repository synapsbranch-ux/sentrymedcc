from sqlalchemy import create_engine, text
from app.core.config import settings

def update_schema_m9():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        print("Starting Schema Update for M9 (Billing)...")
        
        # 1. Create invoice_items table
        try:
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS invoice_items (
                    id UUID PRIMARY KEY,
                    invoice_id UUID REFERENCES patient_invoices(id),
                    service_code VARCHAR(50),
                    description VARCHAR(255),
                    quantity INTEGER,
                    unit_price DECIMAL(10, 2),
                    total DECIMAL(10, 2),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """))
            conn.commit()
            print("Created 'invoice_items' table.")
        except Exception as e:
            print(f"Skipped create invoice_items: {e}")
            conn.rollback()

        # 2. Add DECIMAL columns to patient_invoices
        cols = ['total_amount', 'paid_amount', 'balance_due']
        for col in cols:
            try:
                conn.execute(text(f"ALTER TABLE patient_invoices ADD COLUMN {col} DECIMAL(10, 2) DEFAULT 0.00;"))
                conn.commit()
                print(f"Added '{col}' to patient_invoices.")
            except Exception as e:
                print(f"Skipped patient_invoices.{col}: {e}")
                conn.rollback()

        # 3. Add DECIMAL column to payments
        try:
            conn.execute(text("ALTER TABLE payments ADD COLUMN amount DECIMAL(10, 2) DEFAULT 0.00;"))
            conn.commit()
            print("Added 'amount' to payments.")
        except Exception as e:
            print(f"Skipped payments.amount: {e}")
            conn.rollback()
            
        print("Schema Update M9 Complete.")

if __name__ == "__main__":
    update_schema_m9()
