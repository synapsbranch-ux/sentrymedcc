from sqlalchemy import create_engine, inspect
from app.core.config import settings

engine = create_engine(settings.DATABASE_URL)
inspector = inspect(engine)

print("--- role_permissions columns ---")
try:
    for col in inspector.get_columns("role_permissions"):
        print(f"- {col['name']} ({col['type']})")
except Exception as e:
    print(f"Error: {e}")
