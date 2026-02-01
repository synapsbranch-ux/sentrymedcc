from sqlalchemy import create_engine, inspect
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    # Fallback if .env isn't loaded correctly (though it should be)
    DATABASE_URL = "postgresql://postgres:AacdXhglNmsMIuBjMZrbdgyEanbewfCz@yamabiko.proxy.rlwy.net:11270/railway"

engine = create_engine(DATABASE_URL)
inspector = inspect(engine)

print(f"Connecting to: {DATABASE_URL.split('@')[1]}")

all_tables = sorted(inspector.get_table_names())
print(f"Total Tables found: {len(all_tables)}")

# Keywords to look for based on user request
keywords = ["chat", "ai", "message", "doc", "lab", "result", "sample", "test", "ref", "dict", "lookup"]

print("\n--- Targeted Table Search ---")
found_tables = set()

for table in all_tables:
    # Print if matches keyword
    if any(k in table.lower() for k in keywords):
        found_tables.add(table)
        print(f"\n[MATCH] Table: {table}")
        columns = inspector.get_columns(table)
        for col in columns:
            print(f"  - {col['name']} ({col['type']})")
            
        fks = inspector.get_foreign_keys(table)
        if fks:
            print("  Foreign Keys:")
            for fk in fks:
                print(f"    -> {fk['constrained_columns']} references {fk['referred_table']}.{fk['referred_columns']}")

print("\n--- All Other Tables (for complete context) ---")
for table in all_tables:
    if table not in found_tables:
        print(table)
