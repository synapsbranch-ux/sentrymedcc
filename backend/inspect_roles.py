from sqlalchemy import create_engine, inspect
from app.core.config import settings

engine = create_engine(settings.DATABASE_URL)
inspector = inspect(engine)

print("--- sys_users columns ---")
for col in inspector.get_columns("sys_users"):
    print(f"- {col['name']} ({col['type']})")

print("\n--- roles columns ---")
for col in inspector.get_columns("roles"):
    print(f"- {col['name']} ({col['type']})")
