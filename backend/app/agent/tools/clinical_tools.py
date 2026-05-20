"""
Clinical Agent Tools — Patient, Appointment, Lab, Drug Interaction.

Rules (followrulemodule.md):
- No direct DB queries: calls Service Layer only.
- Tenant isolation is enforced via AgentContext.user_tenant_id.
- No hardcoded mocks or pass stubs.
"""

from typing import Optional
from uuid import UUID
from datetime import datetime

from app.agent.tools.base import AgentContext
from app.services.patient_service import PatientService
from app.services.appointment_service import AppointmentService
from app.services.inventory_service import InventoryService
from app.services.lab_service import LabService
from app.schemas.appointment import AppointmentCreate


# ---------------------------------------------------------------------------
# PATIENT TOOLS
# ---------------------------------------------------------------------------

def search_patient(context: AgentContext, query: str) -> str:
    """
    Search for patients by name or MRN within the current tenant.
    Roles: DOCTOR, NURSE, RECEPTIONIST.
    Returns a text summary of up to 5 matching patients.
    """
    allowed_roles = {"DOCTOR", "NURSE", "RECEPTIONIST", "SUPER_ADMIN", "TENANT_ADMIN"}
    if context.user.role.code not in allowed_roles:
        return "Accès refusé : vous n'avez pas la permission de rechercher des patients."

    service = PatientService(context.db)
    try:
        patients = service.list_patients(
            tenant_id=context.user_tenant_id,
            skip=0,
            limit=5,
            query=query
        )
    except Exception as e:
        return f"Erreur lors de la recherche: {e}"

    if not patients:
        return f"Aucun patient trouvé pour la recherche '{query}'."

    lines = [f"Patients correspondants à '{query}' ({len(patients)} résultat(s)):"]
    for p in patients:
        lines.append(
            f"  - {p.first_name} {p.last_name} | MRN: {p.mrn} | "
            f"DOB: {p.date_of_birth} | ID: {p.id}"
        )
    return "\n".join(lines)


def get_clinical_summary(context: AgentContext, patient_id: str) -> str:
    """
    Retrieve a clinical summary for a patient: demographics, active allergies,
    recent conditions, and latest vitals.
    Roles: DOCTOR, NURSE.
    """
    allowed_roles = {"DOCTOR", "NURSE", "SUPER_ADMIN"}
    if context.user.role.code not in allowed_roles:
        return "Accès refusé : seuls les médecins et infirmiers peuvent consulter le résumé clinique."

    service = PatientService(context.db)
    try:
        pid = UUID(patient_id)
        patient = service.get_patient_full(
            tenant_id=context.user_tenant_id,
            patient_id=pid
        )
    except ValueError:
        return f"ID patient invalide: {patient_id}"
    except Exception as e:
        return f"Patient introuvable: {e}"

    lines = [
        f"=== Résumé Clinique: {patient.first_name} {patient.last_name} ===",
        f"MRN: {patient.mrn} | Sexe: {patient.gender} | DOB: {patient.date_of_birth}",
        f"Téléphone: {patient.phone or 'N/A'} | Email: {patient.email or 'N/A'}",
    ]

    # Allergies
    active_allergies = [a for a in (patient.allergies or []) if getattr(a, "is_active", True)]
    if active_allergies:
        lines.append("\n--- Allergies actives ---")
        for allergy in active_allergies:
            lines.append(
                f"  ⚠ {allergy.allergen} ({allergy.allergen_type}) — "
                f"Réaction: {allergy.reaction} — Sévérité: {allergy.severity}"
            )
    else:
        lines.append("\nAucune allergie active connue.")

    # Medical History
    active_conditions = [
        h for h in (patient.medical_history or [])
        if getattr(h, "status", None) == "Active" or getattr(h, "status", None) == "active"
    ]
    if active_conditions:
        lines.append("\n--- Conditions actives ---")
        for cond in active_conditions[:5]:
            lines.append(f"  • {cond.description} (depuis: {getattr(cond, 'date_onset', 'N/A')})")

    return "\n".join(lines)


def check_drug_interaction(context: AgentContext, drug_name: str, patient_id: str) -> str:
    """
    Check if a drug is contra-indicated for a patient based on known allergies.
    Roles: DOCTOR.
    """
    allowed_roles = {"DOCTOR", "SUPER_ADMIN"}
    if context.user.role.code not in allowed_roles:
        return "Accès refusé : seuls les médecins peuvent vérifier les interactions médicamenteuses."

    service = PatientService(context.db)
    try:
        pid = UUID(patient_id)
        patient = service.get_patient_full(
            tenant_id=context.user_tenant_id,
            patient_id=pid
        )
    except ValueError:
        return f"ID patient invalide: {patient_id}"
    except Exception as e:
        return f"Patient introuvable: {e}"

    drug_lower = drug_name.lower()
    warnings = []
    for allergy in (patient.allergies or []):
        allergen_lower = allergy.allergen.lower()
        if allergen_lower in drug_lower or drug_lower in allergen_lower:
            warnings.append(
                f"⚠️ ALERTE: Le patient est allergique à '{allergy.allergen}' "
                f"(sévérité: {allergy.severity}, réaction: {allergy.reaction})."
            )

    if warnings:
        return (
            f"Résultat de vérification pour '{drug_name}' — "
            f"Patient: {patient.first_name} {patient.last_name}\n"
            + "\n".join(warnings)
        )
    return (
        f"Aucune allergie connue contre-indiquant '{drug_name}' "
        f"pour {patient.first_name} {patient.last_name}. "
        f"Veuillez tout de même vérifier les interactions médicamenteuses complètes."
    )


# ---------------------------------------------------------------------------
# APPOINTMENT TOOLS
# ---------------------------------------------------------------------------

def book_appointment(
    context: AgentContext,
    patient_id: str,
    provider_id: str,
    start_time: str,
    end_time: str,
    appointment_type: str = "Consultation",
    reason: Optional[str] = None,
) -> str:
    """
    Book an appointment for a patient with a provider.
    Roles: RECEPTIONIST, DOCTOR, NURSE.
    start_time and end_time in ISO 8601 format (e.g., '2026-05-15T09:00:00').
    """
    allowed_roles = {"RECEPTIONIST", "DOCTOR", "NURSE", "TENANT_ADMIN", "SUPER_ADMIN"}
    if context.user.role.code not in allowed_roles:
        return "Accès refusé : vous n'avez pas la permission de créer des rendez-vous."

    service = AppointmentService(context.db)
    try:
        pid = UUID(patient_id)
        prov_id = UUID(provider_id)
        start_dt = datetime.fromisoformat(start_time)
        end_dt = datetime.fromisoformat(end_time)
    except (ValueError, TypeError) as e:
        return f"Paramètre invalide: {e}. Utilisez le format ISO 8601 pour les dates."

    appt_data = AppointmentCreate(
        patient_id=pid,
        provider_id=prov_id,
        start_time=start_dt,
        end_time=end_dt,
        type=appointment_type,
        reason=reason or ""
    )

    try:
        appt = service.create_appointment(
            tenant_id=context.user_tenant_id,
            data=appt_data
        )
        return (
            f"Rendez-vous créé avec succès (ID: {appt.id}). "
            f"Date: {start_dt.strftime('%d/%m/%Y %H:%M')} — Type: {appointment_type}."
        )
    except Exception as e:
        return f"Impossible de créer le rendez-vous: {e}"


def get_todays_appointments(context: AgentContext) -> str:
    """
    Get today's appointment list for the current authenticated provider.
    Roles: DOCTOR, NURSE, RECEPTIONIST.
    """
    allowed_roles = {"DOCTOR", "NURSE", "RECEPTIONIST", "TENANT_ADMIN", "SUPER_ADMIN"}
    if context.user.role.code not in allowed_roles:
        return "Accès refusé."

    service = AppointmentService(context.db)
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start.replace(hour=23, minute=59, second=59)

    try:
        appts = service.list_appointments(
            tenant_id=context.user_tenant_id,
            start=today_start,
            end=today_end,
            staff_id=context.user.id if context.user.role.code == "DOCTOR" else None
        )
    except Exception as e:
        return f"Erreur lors de la récupération des rendez-vous: {e}"

    if not appts:
        return "Aucun rendez-vous prévu pour aujourd'hui."

    lines = [f"Rendez-vous du jour ({len(appts)}):"]
    for a in appts:
        lines.append(
            f"  {a.scheduled_at.strftime('%H:%M')} — "
            f"Patient ID: {a.patient_id} — "
            f"Type: {getattr(a, 'type', 'N/A')} — "
            f"Statut: {a.status}"
        )
    return "\n".join(lines)


def check_stock(context: AgentContext, query: Optional[str] = None, low_stock_only: bool = False) -> str:
    """
    Check product stock levels or low-stock alerts.
    Roles: PHARMACIST, LAB_TECH, TENANT_ADMIN, SUPER_ADMIN.
    """
    allowed_roles = {"PHARMACIST", "LAB_TECH", "TENANT_ADMIN", "SUPER_ADMIN"}
    if context.user.role.code not in allowed_roles:
        return "Acces refuse : vous n'avez pas la permission de consulter le stock."

    service = InventoryService(context.db)
    try:
        products = service.get_alerts(context.user_tenant_id) if low_stock_only else service.list_products(
            tenant_id=context.user_tenant_id,
            search=query,
        )
    except Exception as e:
        return f"Erreur lors de la consultation du stock: {e}"

    if not products:
        scope = "en alerte" if low_stock_only else f"pour '{query}'" if query else ""
        return f"Aucun produit trouve {scope}.".strip()

    lines = [f"Etat du stock ({len(products)} produit(s)):"]
    for product in products[:10]:
        total_quantity = sum(batch.quantity for batch in product.stock)
        lines.append(
            f"  - {product.name} | SKU: {product.sku} | Stock total: {total_quantity} | Seuil: {product.reorder_level}"
        )
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# LAB TOOLS
# ---------------------------------------------------------------------------

def get_pending_lab_orders(context: AgentContext) -> str:
    """
    List pending lab orders for the current tenant.
    Roles: DOCTOR, LAB_TECH.
    """
    allowed_roles = {"DOCTOR", "LAB_TECH", "NURSE", "SUPER_ADMIN"}
    if context.user.role.code not in allowed_roles:
        return "Accès refusé : rôle insuffisant pour voir les analyses en attente."

    service = LabService(context.db)
    try:
        orders = service.list_orders(
            tenant_id=context.user_tenant_id,
            status="ordered"
        )
        orders = orders[:10]
    except Exception as e:
        return f"Erreur: {e}"

    if not orders:
        return "Aucune analyse en attente."

    lines = [f"Analyses en attente ({len(orders)}):"]
    for o in orders:
        lines.append(
            f"  [{o.order_number}] Patient ID: {o.patient_id} — "
            f"Priorité: {getattr(o, 'priority', 'Normal')} — "
            f"Demandé le: {o.created_at.strftime('%d/%m %H:%M')}"
        )
    return "\n".join(lines)
