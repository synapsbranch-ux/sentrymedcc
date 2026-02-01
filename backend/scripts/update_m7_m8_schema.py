from sqlalchemy import create_engine, text
from app.core.config import settings

def update_schema_m7_m8():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        print("Starting Schema Update for M7 & M8...")
        
        # 1. Products: Add 'reorder_level'
        try:
            conn.execute(text("ALTER TABLE products ADD COLUMN reorder_level INTEGER DEFAULT 0;"))
            conn.commit()
            print("Added 'reorder_level' to products.")
        except Exception as e:
            print(f"Skipped products.reorder_level: {e}")
            conn.rollback()

        # 2. InventoryStock: Add 'batch_number', 'expiry_date'
        try:
            conn.execute(text("ALTER TABLE inventory_stock ADD COLUMN batch_number VARCHAR(100);"))
            conn.commit()
            print("Added 'batch_number' to inventory_stock.")
        except Exception as e:
            print(f"Skipped inventory_stock.batch_number: {e}")
            conn.rollback()

        try:
            conn.execute(text("ALTER TABLE inventory_stock ADD COLUMN expiry_date DATE;"))
            conn.commit()
            print("Added 'expiry_date' to inventory_stock.")
        except Exception as e:
            print(f"Skipped inventory_stock.expiry_date: {e}")
            conn.rollback()
            
        print("Schema Update M7/M8 Complete.")

if __name__ == "__main__":
    update_schema_m7_m8()
