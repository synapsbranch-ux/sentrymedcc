from sqlmodel import create_engine, SQLModel, Session
from app.core.config import settings

# Create the engine
# echo=True is good for dev to see SQL queries, but should be False in prod
engine = create_engine(settings.DATABASE_URL, echo=True)

def init_db():
    pass
    # SQLModel.metadata.create_all(engine) 
    # NOTE: We use existing DB, so we generally don't create_all unless strictly needed for new tables.
    # For now, assuming tables exist or managed by Alembic.
