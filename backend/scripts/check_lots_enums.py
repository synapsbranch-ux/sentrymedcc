from sqlalchemy import create_engine, inspect, text
from app.core.config import settings

def check_lots_enums():
    engine = create_engine(settings.DATABASE_URL)
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    
    # Check for product_lots
    if 'product_lots' in tables:
        print("\nColumns in product_lots:")
        columns = inspector.get_columns('product_lots')
        for col in columns:
            print(f" - {col['name']} ({col['type']})")
    else:
        print("\nTable product_lots NOT found.")

    # Check Enums
    with engine.connect() as conn:
        targets = ['prescription_status', 'movement_type']
        for t in targets:
            try:
                res = conn.execute(text(f"SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_enum.enumtypid = pg_type.oid WHERE pg_type.typname = '{t}'"))
                print(f"{t}: {[r[0] for r in res]}")
            except:
                print(f"{t}: Error or not found")

if __name__ == "__main__":
    check_lots_enums()
