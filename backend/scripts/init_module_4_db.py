from sqlmodel import SQLModel, create_engine
from app.core.config import settings
# Import models to register them with SQLModel.metadata
from app.models.patient import Patient, MedicalHistory, Allergy, PatientDocument

def init_db():
    print("Initializing Module 4 DB Tables...")
    engine = create_engine(settings.DATABASE_URL)
    SQLModel.metadata.create_all(engine)
    print("Module 4 Tables created successfully.")

if __name__ == "__main__":
    init_db()
