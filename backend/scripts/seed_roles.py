import sys
import os

# Add backend directory to path to allow imports
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from sqlmodel import Session, select
from app.core.db import engine
from app.models.user import Role

def get_role_definitions():
    """
    Returns the master list of Roles and their default Permissions.
    Based on role_permission_design_spec.md
    """
    return [
        {
            "name": "SUPER_ADMIN",
            "code": "SUPER_ADMIN",
            "description": "SentryMed internal staff / Platform Owner.",
            "is_system": True,
            "permissions": {"*": True} # Wildcard for full access
        },
        {
            "name": "TENANT_ADMIN",
            "code": "TENANT_ADMIN",
            "description": "Hospital Director / IT Admin.",
            "is_system": False,
            "permissions": {
                "dashboard:access": True,
                "dashboard:stats:global": True,
                "dashboard:widgets:my_appts": True,
                "dashboard:widgets:pending_patients": True,
                "dashboard:widgets:stock_alerts": True,
                "users:manage": True,
                "patients:list": True, "patients:view": True, "patients:create": True, "patients:update": True, "patients:delete": True,
                "patients:history:view": True, "patients:allergies:edit": True,
                "appointments:list": True, "appointments:create": True, "appointments:update": True, "appointments:cancel": True, "appointments:checkin": True, "appointments:my": True,
                "encounters:list": True, "encounters:view": True, "vitals:record": True,
                "prescriptions:view": True,
                "inventory:products:view": True, "inventory:products:manage": True, "inventory:stock:view": True, "inventory:stock:adjust": True, "inventory:stock:receive": True,
                "billing:services:manage": True, "billing:invoices:list": True, "billing:invoices:create": True, "billing:invoices:void": True, "billing:payments:record": True, "billing:reports:view": True,
            }
        },
        {
            "name": "DOCTOR",
            "code": "DOCTOR",
            "description": "Physician with full clinical access.",
            "is_system": False,
            "permissions": {
                "dashboard:access": True,
                "dashboard:widgets:my_appts": True,
                "dashboard:widgets:pending_patients": True,
                "dashboard:widgets:lab_results": True,
                "patients:list": True, "patients:view": True, "patients:create": True, "patients:update": True,
                "patients:history:view": True, "patients:history:edit": True, "patients:allergies:edit": True,
                "appointments:list": True, "appointments:create": True, "appointments:update": True, "appointments:cancel": True, "appointments:checkin": True, "appointments:my": True,
                "encounters:list": True, "encounters:create": True, "encounters:view": True, "encounters:close": True, 
                "vitals:record": True, "notes:create": True, "diagnoses:create": True,
                "prescriptions:create": True, "prescriptions:sign": True, "prescriptions:view": True, "prescriptions:cancel": True,
                "billing:invoices:create": True, # Docs can generate encounter bill
                "lab:orders:create": True, "lab:orders:view": True, "lab:results:validate": True
            }
        },
        {
            "name": "NURSE",
            "code": "NURSE",
            "description": "Clinical support.",
            "is_system": False,
            "permissions": {
                "dashboard:access": True,
                "dashboard:widgets:my_appts": True,
                "dashboard:widgets:pending_patients": True,
                "patients:list": True, "patients:view": True, "patients:create": True, "patients:update": True,
                "patients:history:view": True, "patients:allergies:edit": True,
                "appointments:list": True, "appointments:create": True, "appointments:update": True, "appointments:cancel": True, "appointments:checkin": True, "appointments:my": True,
                "encounters:list": True, "encounters:view": True, "vitals:record": True,
                "prescriptions:view": True,
                "billing:invoices:list": True, "billing:invoices:create": True, "billing:payments:record": True,
                "lab:orders:view": True, "lab:samples:collect": True
            }
        },
        {
            "name": "RECEPTIONIST",
            "code": "RECEPTIONIST",
            "description": "Front desk and scheduling.",
            "is_system": False,
            "permissions": {
                "dashboard:access": True,
                "dashboard:widgets:my_appts": True,
                "dashboard:widgets:pending_patients": True,
                "patients:list": True, "patients:view": True, "patients:create": True, "patients:update": True,
                "appointments:list": True, "appointments:create": True, "appointments:update": True, "appointments:cancel": True, "appointments:checkin": True, "appointments:my": True,
                "prescriptions:view": True,
                "billing:invoices:list": True, "billing:invoices:create": True, "billing:payments:record": True
            }
        },
        {
            "name": "BILLING_AGENT",
            "code": "BILLING_AGENT",
            "description": "Financial management.",
            "is_system": False,
            "permissions": {
                "dashboard:access": True,
                "billing:services:manage": True, "billing:invoices:list": True, "billing:invoices:create": True, "billing:invoices:void": True, "billing:payments:record": True, "billing:reports:view": True,
            }
        },
        {
            "name": "LAB_TECH",
            "code": "LAB_TECH",
            "description": "Laboratory technician.",
            "is_system": False,
            "permissions": {
                "dashboard:access": True,
                "dashboard:widgets:stock_alerts": True,
                "dashboard:widgets:lab_results": True,
                "inventory:products:view": True, "inventory:stock:view": True, "inventory:stock:receive": True,
                "lab:orders:view": True, "lab:samples:collect": True, "lab:results:enter": True, "lab:results:validate": True
            }
        },
        {
            "name": "PHARMACIST",
            "code": "PHARMACIST",
            "description": "Pharmacy and inventory.",
            "is_system": False,
            "permissions": {
                "dashboard:access": True,
                "dashboard:widgets:stock_alerts": True,
                "patients:list": True, "patients:view": True, "patients:history:view": True, "patients:allergies:edit": True,
                "inventory:products:view": True, "inventory:products:manage": True, "inventory:stock:view": True, "inventory:stock:adjust": True, "inventory:stock:receive": True,
                "pharmacy:dispense": True, "pharmacy:pos:sell": True
            }
        },
        {
             "name": "RADIOLOGIST",
             "code": "RADIOLOGIST",
             "description": "Imaging specialist.",
             "is_system": False,
             "permissions": {
                 "dashboard:access": True
                 # Needs specific radiology permissions if defined, sticking to spec
             }
        }
    ]

def seed_roles():
    print("Seeding Roles...")
    roles = get_role_definitions()
    
    with Session(engine) as session:
        for r_def in roles:
            # Check if exists by code
            statement = select(Role).where(Role.code == r_def["code"])
            existing_role = session.exec(statement).first()
            
            if existing_role:
                print(f"Updating existing role: {r_def['name']}")
                existing_role.name = r_def["name"]
                existing_role.description = r_def["description"]
                existing_role.permissions = r_def["permissions"]
                existing_role.is_system = r_def["is_system"]
                session.add(existing_role)
            else:
                print(f"Creating new role: {r_def['name']}")
                new_role = Role(
                    name=r_def["name"],
                    code=r_def["code"],
                    description=r_def["description"],
                    is_system=r_def["is_system"],
                    permissions=r_def["permissions"]
                )
                session.add(new_role)
        
        session.commit()
        print("Roles seeded successfully.")

if __name__ == "__main__":
    seed_roles()
