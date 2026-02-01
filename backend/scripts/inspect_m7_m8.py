from sqlalchemy import create_engine, inspect
from app.core.config import settings

def inspect_m7_m8():
    engine = create_engine(settings.DATABASE_URL)
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    targets = ['prescriptions', 'prescription_items', 'products', 'inventory_stock', 'stock_movements']
    
    for table in targets:
        if table in tables:
            print(f"\nColumns in {table}:")
            columns = inspector.get_columns(table)
            for col in columns:
                print(f" - {col['name']} ({col['type']})")
        else:
            print(f"\nTable {table} NOT found.")

if __name__ == "__main__":
    inspect_m7_m8()
