from sqlalchemy import create_engine, text
from app.core.config import settings

def update_schema():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        print("Starting Schema Update for M5 & M6...")
        
        # 1. Appointments: Add 'type'
        try:
            conn.execute(text("ALTER TABLE appointments ADD COLUMN type VARCHAR(50);"))
            conn.commit()
            print("Added 'type' to appointments.")
        except Exception as e:
            print(f"Skipped appointments.type: {e}")
            conn.rollback()

        # 2. Encounters: Add SOAP fields
        soap_fields = ['subjective', 'objective', 'assessment', 'plan']
        for field in soap_fields:
            try:
                conn.execute(text(f"ALTER TABLE encounters ADD COLUMN {field} TEXT;"))
                conn.commit()
                print(f"Added '{field}' to encounters.")
            except Exception as e:
                print(f"Skipped encounters.{field}: {e}")
                conn.rollback()

        # 3. Encounters: Add 'billing_code'
        try:
            conn.execute(text("ALTER TABLE encounters ADD COLUMN billing_code VARCHAR(50);"))
            conn.commit()
            print("Added 'billing_code' to encounters.")
        except Exception as e:
            print(f"Skipped encounters.billing_code: {e}")
            conn.rollback()

        # 4. Vital Signs: Add attributes
        vitals = [
            ("height_cm", "INTEGER"), 
            ("weight_kg", "DECIMAL(5,2)"), 
            ("bmi", "DECIMAL(5,2)"), 
            ("spo2", "INTEGER")
        ]
        for v_name, v_type in vitals:
            try:
                conn.execute(text(f"ALTER TABLE vital_signs ADD COLUMN {v_name} {v_type};"))
                conn.commit()
                print(f"Added '{v_name}' to vital_signs.")
            except Exception as e:
                print(f"Skipped vital_signs.{v_name}: {e}")
                conn.rollback()
                
        print("Schema Update Complete.")

if __name__ == "__main__":
    update_schema()
