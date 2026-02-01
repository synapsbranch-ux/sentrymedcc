from sqlalchemy import create_engine, text
from app.core.config import settings

def update_schema_m11():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        print("Starting Schema Update for M11 (Pharmacy POS)...")
        
        # 1. Create pharmacy_sales table
        try:
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS pharmacy_sales (
                    id UUID PRIMARY KEY,
                    tenant_id UUID NOT NULL,
                    buyer_name VARCHAR(255),
                    total_amount DECIMAL(10, 2) DEFAULT 0.00,
                    payment_method VARCHAR(50),
                    sold_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    sold_by_id UUID,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """))
            conn.execute(text("CREATE INDEX IF NOT EXISTS idx_pharmacy_sales_tenant_id ON pharmacy_sales (tenant_id);"))
            conn.commit()
            print("Created 'pharmacy_sales' table.")
        except Exception as e:
            print(f"Skipped create pharmacy_sales: {e}")
            conn.rollback()

        # 2. Create pharmacy_sale_items table
        try:
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS pharmacy_sale_items (
                    id UUID PRIMARY KEY,
                    sale_id UUID REFERENCES pharmacy_sales(id),
                    product_id UUID REFERENCES products(id),
                    product_name VARCHAR(255), -- Snapshot in case product deleted/changed
                    quantity INTEGER,
                    unit_price DECIMAL(10, 2),
                    subtotal DECIMAL(10, 2),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """))
            conn.execute(text("CREATE INDEX IF NOT EXISTS idx_pharmacy_sale_items_sale_id ON pharmacy_sale_items (sale_id);"))
            conn.commit()
            print("Created 'pharmacy_sale_items' table.")
        except Exception as e:
            print(f"Skipped create pharmacy_sale_items: {e}")
            conn.rollback()
            
        print("Schema Update M11 Complete.")

if __name__ == "__main__":
    update_schema_m11()
