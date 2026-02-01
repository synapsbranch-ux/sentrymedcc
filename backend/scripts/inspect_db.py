from sqlalchemy import create_engine, inspect
from app.core.config import settings

def inspect_db():
    engine = create_engine(settings.DATABASE_URL)
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    print(f"Tables: {tables}")
    
    for table in ['patients', 'medical_history', 'allergies', 'patient_documents']:
        if table in tables:
            print(f"\nColumns in {table}:")
            columns = inspector.get_columns(table)
            for col in columns:
                print(f" - {col['name']} ({col['type']})")
        else:
            print(f"\nTable {table} NOT found.")

if __name__ == "__main__":
    inspect_db()
