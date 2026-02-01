from sqlalchemy import create_engine, inspect
from app.core.config import settings

def check_lab_details():
    engine = create_engine(settings.DATABASE_URL)
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    targets = ['lab_order_tests', 'lab_result_values']
    
    for table in targets:
        if table in tables:
            print(f"\nColumns in {table}:")
            columns = inspector.get_columns(table)
            for col in columns:
                print(f" - {col['name']} ({col['type']})")
        else:
            print(f"\nTable {table} NOT found.")

if __name__ == "__main__":
    check_lab_details()
