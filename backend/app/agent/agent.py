"""
SentryMed.cc — Medical AI Agent

Architecture:
- Model: Google Gemini (gemini-1.5-pro-latest) via google-generativeai SDK
- Tools: Python functions registered as Gemini Function Calling declarations
- Context: Every tool call is scoped to the authenticated user's tenant (no bypasses)
- Safety: The agent acts ON BEHALF of the user — it cannot escalate privileges

Tool Registry:
  search_patient, get_clinical_summary, check_drug_interaction,
  book_appointment, get_todays_appointments, get_pending_lab_orders,
  staff_onboard_user (admin only), staff_block_user (admin only)
"""

import json
import logging
from typing import Any, Dict, List, Optional
from uuid import UUID

import google.generativeai as genai
from google.generativeai.types import content_types

from app.core.config import settings
from app.agent.tools.base import AgentContext
from app.agent.tools.clinical_tools import (
    search_patient,
    get_clinical_summary,
    check_drug_interaction,
    book_appointment,
    check_stock,
    get_todays_appointments,
    get_pending_lab_orders,
)
from app.agent.tools.admin_tools import (
    staff_onboard_user,
    staff_block_user,
    admin_create_tenant,
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Gemini Tool Declarations (Function Calling Schemas)
# ---------------------------------------------------------------------------

TOOL_DECLARATIONS = [
    {
        "name": "search_patient",
        "description": "Recherche des patients par nom ou MRN dans le tenant courant.",
        "parameters": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Nom du patient ou numéro MRN à rechercher."
                }
            },
            "required": ["query"]
        }
    },
    {
        "name": "get_clinical_summary",
        "description": "Récupère le résumé clinique complet d'un patient: allergies, antécédents, signes vitaux.",
        "parameters": {
            "type": "object",
            "properties": {
                "patient_id": {
                    "type": "string",
                    "description": "UUID du patient."
                }
            },
            "required": ["patient_id"]
        }
    },
    {
        "name": "check_drug_interaction",
        "description": "Vérifie si un médicament est contre-indiqué pour un patient en fonction de ses allergies connues.",
        "parameters": {
            "type": "object",
            "properties": {
                "drug_name": {"type": "string", "description": "Nom du médicament à vérifier."},
                "patient_id": {"type": "string", "description": "UUID du patient."}
            },
            "required": ["drug_name", "patient_id"]
        }
    },
    {
        "name": "book_appointment",
        "description": "Crée un rendez-vous pour un patient avec un prestataire de soins.",
        "parameters": {
            "type": "object",
            "properties": {
                "patient_id": {"type": "string", "description": "UUID du patient."},
                "provider_id": {"type": "string", "description": "UUID du médecin/prestataire."},
                "start_time": {"type": "string", "description": "Heure de début ISO 8601, ex: '2026-05-15T09:00:00'."},
                "end_time": {"type": "string", "description": "Heure de fin ISO 8601."},
                "appointment_type": {"type": "string", "description": "Type: Consultation, Suivi, Procédure."},
                "reason": {"type": "string", "description": "Motif du rendez-vous (optionnel)."}
            },
            "required": ["patient_id", "provider_id", "start_time", "end_time"]
        }
    },
    {
        "name": "get_todays_appointments",
        "description": "Récupère la liste des rendez-vous du jour pour le prestataire connecté.",
        "parameters": {
            "type": "object",
            "properties": {}
        }
    },
    {
        "name": "get_pending_lab_orders",
        "description": "Liste les analyses de laboratoire en attente dans le tenant courant.",
        "parameters": {
            "type": "object",
            "properties": {}
        }
    },
    {
        "name": "check_stock",
        "description": "Consulte le stock d'un produit ou remonte les alertes de rupture dans le tenant courant.",
        "parameters": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Nom ou SKU du produit a rechercher."},
                "low_stock_only": {"type": "boolean", "description": "Retourner uniquement les produits sous le seuil de reapprovisionnement."}
            }
        }
    },
    {
        "name": "staff_onboard_user",
        "description": "Crée un nouveau membre du personnel dans le tenant. Réservé au TENANT_ADMIN.",
        "parameters": {
            "type": "object",
            "properties": {
                "email": {"type": "string"},
                "role_code": {"type": "string", "description": "Ex: DOCTOR, NURSE, RECEPTIONIST"},
                "first_name": {"type": "string"},
                "last_name": {"type": "string"},
                "password": {"type": "string", "description": "Mot de passe temporaire initial."}
            },
            "required": ["email", "role_code", "first_name", "last_name", "password"]
        }
    },
    {
        "name": "staff_block_user",
        "description": "Bloque un membre du personnel (désactive son accès). Réservé au TENANT_ADMIN.",
        "parameters": {
            "type": "object",
            "properties": {
                "email": {"type": "string", "description": "Email du membre à bloquer."}
            },
            "required": ["email"]
        }
    },
    {
        "name": "admin_create_tenant",
        "description": "Cree un nouveau tenant hospitalier. Reserve au SUPER_ADMIN.",
        "parameters": {
            "type": "object",
            "properties": {
                "name": {"type": "string", "description": "Nom du tenant."},
                "slug": {"type": "string", "description": "Slug unique du tenant."},
                "admin_email": {"type": "string", "description": "Email de l'administrateur initial."},
                "plan": {"type": "string", "description": "Plan d'abonnement initial."}
            },
            "required": ["name", "slug", "admin_email"]
        }
    },
]

# Map tool name -> Python function
TOOL_DISPATCH: Dict[str, Any] = {
    "search_patient": search_patient,
    "get_clinical_summary": get_clinical_summary,
    "check_drug_interaction": check_drug_interaction,
    "book_appointment": book_appointment,
    "check_stock": check_stock,
    "get_todays_appointments": get_todays_appointments,
    "get_pending_lab_orders": get_pending_lab_orders,
    "staff_onboard_user": staff_onboard_user,
    "staff_block_user": staff_block_user,
    "admin_create_tenant": admin_create_tenant,
}

SYSTEM_PROMPT = """Tu es SentryMed AI, l'assistant médical intelligent de la plateforme SentryMed.cc.
Tu assistes les professionnels de santé (médecins, infirmiers, réceptionnistes, admins) en leur permettant 
d'accéder rapidement aux informations cliniques et administratives.

Règles absolues:
1. Tu agis UNIQUEMENT pour le bénéfice du patient et du personnel autorisé.
2. Tu ne révèles JAMAIS d'informations d'un patient à une personne non autorisée.
3. Tu ne peux PAS modifier des données critiques (prescriptions, diagnostics) directement — 
   tu orientes l'utilisateur vers l'interface appropriée.
4. Pour toute urgence médicale, tu rappelles de contacter immédiatement les services d'urgence.
5. Tu réponds en français par défaut, sauf si l'utilisateur écrit dans une autre langue.
6. Tu utilises les outils disponibles pour répondre aux questions cliniques et administratives.

Capacités:
- Rechercher des patients par nom ou MRN
- Obtenir un résumé clinique (allergies, antécédents)
- Vérifier les interactions médicamenteuses/allergies
- Consulter les niveaux de stock ou les alertes de rupture
- Consulter les rendez-vous du jour
- Lister les analyses en attente
- Créer des rendez-vous (si autorisé)
- Gérer le personnel (si Admin)
- Créer un tenant hospitalier (si Super Admin)
"""


def _execute_tool(tool_name: str, tool_args: dict, context: AgentContext) -> str:
    """Dispatch a tool call and return its string result."""
    func = TOOL_DISPATCH.get(tool_name)
    if not func:
        return f"Outil inconnu: {tool_name}"
    try:
        result = func(context=context, **tool_args)
        return str(result)
    except Exception as e:
        logger.error(f"Tool {tool_name} raised: {e}", exc_info=True)
        return f"Erreur lors de l'exécution de l'outil '{tool_name}': {str(e)}"


def run_agent(
    context: AgentContext,
    conversation_history: List[Dict[str, str]],
    user_message: str,
) -> str:
    """
    Main agent entry point.
    
    Args:
        context:              Authenticated agent context (user, db, tenant_id).
        conversation_history: Prior messages as [{"role": "user"|"model", "content": str}].
        user_message:         The new user message.
    
    Returns:
        The agent's text response.
    """
    genai.configure(api_key=settings.GOOGLE_API_KEY)

    # Build Gemini tool spec
    gemini_tools = [genai.protos.Tool(
        function_declarations=[
            genai.protos.FunctionDeclaration(**decl) for decl in TOOL_DECLARATIONS
        ]
    )]

    model = genai.GenerativeModel(
        model_name=settings.GEMINI_MODEL,
        system_instruction=SYSTEM_PROMPT,
        tools=gemini_tools,
    )

    # Build history in Gemini format
    gemini_history = []
    for msg in conversation_history:
        role = msg.get("role", "user")
        gemini_history.append(
            {"role": role, "parts": [{"text": msg.get("content", "")}]}
        )

    chat = model.start_chat(history=gemini_history)

    # Agentic loop: send message, handle tool calls if any
    response = chat.send_message(user_message)

    max_iterations = 5  # Guard against infinite tool loops
    iteration = 0

    while iteration < max_iterations:
        iteration += 1

        # Check if Gemini wants to call a tool
        candidate = response.candidates[0] if response.candidates else None
        if not candidate:
            break

        tool_calls_made = False
        tool_results = []

        for part in candidate.content.parts:
            if hasattr(part, "function_call") and part.function_call:
                fc = part.function_call
                tool_name = fc.name
                tool_args = dict(fc.args) if fc.args else {}

                logger.info(f"Agent calling tool: {tool_name}({tool_args})")
                result_text = _execute_tool(tool_name, tool_args, context)
                logger.info(f"Tool {tool_name} result: {result_text[:200]}")

                tool_results.append(
                    genai.protos.Part(
                        function_response=genai.protos.FunctionResponse(
                            name=tool_name,
                            response={"result": result_text}
                        )
                    )
                )
                tool_calls_made = True

        if not tool_calls_made:
            # No more tool calls — extract final text response
            break

        # Send tool results back to model
        response = chat.send_message(tool_results)

    # Extract final text
    try:
        final_text = response.text
    except Exception:
        # Fallback: concatenate all text parts
        parts = []
        if response.candidates:
            for part in response.candidates[0].content.parts:
                if hasattr(part, "text") and part.text:
                    parts.append(part.text)
        final_text = "\n".join(parts) if parts else "Je n'ai pas pu générer une réponse."

    return final_text
