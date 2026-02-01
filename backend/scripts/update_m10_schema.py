from sqlalchemy import create_engine, text
from app.core.config import settings

def update_schema_m10():
    engine = create_engine(settings.DATABASE_URL)
    with engine.connect() as conn:
        print("Starting Schema Update for M10 (Lab)...")
        
        # 1. Create ref_lab_ranges table
        try:
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS ref_lab_ranges (
                    id UUID PRIMARY KEY,
                    parameter_id UUID REFERENCES ref_lab_parameters(id),
                    gender VARCHAR(10), -- 'male', 'female', 'both'
                    age_min INTEGER DEFAULT 0,
                    age_max INTEGER DEFAULT 120,
                    min_value DECIMAL(10, 2),
                    max_value DECIMAL(10, 2),
                    panic_min DECIMAL(10, 2),
                    panic_max DECIMAL(10, 2),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """))
            conn.commit()
            print("Created 'ref_lab_ranges' table.")
        except Exception as e:
            print(f"Skipped create ref_lab_ranges: {e}")
            conn.rollback()

        # 2. Add input_type to ref_lab_parameters
        try:
            conn.execute(text("ALTER TABLE ref_lab_parameters ADD COLUMN input_type VARCHAR(20) DEFAULT 'numeric';"))
            conn.commit()
            print("Added 'input_type' to ref_lab_parameters.")
        except Exception as e:
            print(f"Skipped ref_lab_parameters.input_type: {e}")
            conn.rollback()

        # 3. Add value_num to lab_result_values
        try:
            conn.execute(text("ALTER TABLE lab_result_values ADD COLUMN value_num DECIMAL(10, 2);"))
            conn.commit()
            print("Added 'value_num' to lab_result_values.")
        except Exception as e:
            print(f"Skipped lab_result_values.value_num: {e}")
            conn.rollback()
            
        print("Schema Update M10 Complete.")

if __name__ == "__main__":
    update_schema_m10()
