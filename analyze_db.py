import os
from sqlalchemy import create_engine, inspect
from urllib.parse import quote_plus
import sys

# Hardcoded from the .env file I read earlier
# postgresql://postgres:AacdXhglNmsMIuBjMZrbdgyEanbewfCz@yamabiko.proxy.rlwy.net:11270/railway
DB_URL = "postgresql://postgres:AacdXhglNmsMIuBjMZrbdgyEanbewfCz@yamabiko.proxy.rlwy.net:11270/railway"

def analyze_schema():
    print(f"Connecting to database...")
    try:
        engine = create_engine(DB_URL)
        inspector = inspect(engine)
        
        tables = inspector.get_table_names()
        print(f"Found {len(tables)} tables total.")
        
        keywords = ["brand", "style", "theme", "config", "setting", "domain", "tenant", "custom"]
        print(f"Searching for tables containing: {keywords}")
        print("-" * 50)
        
        relevant_tables = [t for t in tables if any(k in t.lower() for k in keywords)]
        
        if not relevant_tables:
            print("No matching tables found.")
            # Print all tables just in case we miss the keyword
            print("All tables:", tables)
        
        for table_name in relevant_tables:
            print(f"\nTABLE: {table_name}")
            columns = inspector.get_columns(table_name)
            for col in columns:
                pk_marker = " [PK]" if col.get('primary_key') else ""
                nullable = "NULL" if col.get('nullable') else "NOT NULL"
                print(f"  - {col['name']} ({col['type']}) {nullable}{pk_marker}")

    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    analyze_schema()
