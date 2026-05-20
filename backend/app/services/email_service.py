import logging
from datetime import datetime
from typing import Any, Dict, Optional

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


class EmailService:
    api_url = "https://api.resend.com/emails"

    def is_configured(self) -> bool:
        return bool(settings.RESEND_API_KEY and settings.EMAIL_FROM)

    def send(self, to: Optional[str], template_alias: str, data: Optional[Dict[str, Any]] = None) -> bool:
        if not to:
            return False

        payload = data or {}
        subject, html = self._render_template(template_alias, payload)

        if not self.is_configured():
            logger.info("Skipping email '%s' because RESEND_API_KEY/EMAIL_FROM is not configured", template_alias)
            return False

        try:
            response = httpx.post(
                self.api_url,
                headers={
                    "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": settings.EMAIL_FROM,
                    "to": [to],
                    "subject": subject,
                    "html": html,
                },
                timeout=15.0,
            )
            response.raise_for_status()
            return True
        except Exception as exc:
            logger.warning("Failed to send email '%s' to %s: %s", template_alias, to, exc)
            return False

    def send_invite_staff(self, to: Optional[str], **data: Any) -> bool:
        return self.send(to, "invite_staff", data)

    def send_appointment_confirmation(self, to: Optional[str], **data: Any) -> bool:
        return self.send(to, "appointment_confirm", data)

    def send_lab_results_ready(self, to: Optional[str], **data: Any) -> bool:
        return self.send(to, "lab_results_ready", data)

    def send_invoice_due(self, to: Optional[str], **data: Any) -> bool:
        return self.send(to, "invoice_due", data)

    def send_patient_waiting(self, to: Optional[str], **data: Any) -> bool:
        return self.send(to, "patient_waiting", data)

    def _render_template(self, template_alias: str, data: Dict[str, Any]) -> tuple[str, str]:
        renderers = {
            "invite_staff": self._render_invite_staff,
            "appointment_confirm": self._render_appointment_confirm,
            "lab_results_ready": self._render_lab_results_ready,
            "invoice_due": self._render_invoice_due,
            "patient_waiting": self._render_patient_waiting,
        }
        renderer = renderers.get(template_alias, self._render_generic)
        return renderer(data)

    def _render_invite_staff(self, data: Dict[str, Any]) -> tuple[str, str]:
        full_name = (data.get("full_name") or "Nouvel utilisateur").strip()
        role_code = data.get("role_code") or "STAFF"
        temporary_password = data.get("temporary_password") or ""
        tenant_name = data.get("tenant_name") or "SentryMed"
        subject = f"Invitation SentryMed pour {tenant_name}"
        html = f"""
        <h2>Bienvenue sur SentryMed</h2>
        <p>Bonjour {full_name},</p>
        <p>Votre compte {role_code} a ete cree pour <strong>{tenant_name}</strong>.</p>
        <p>Mot de passe initial: <strong>{temporary_password}</strong></p>
        <p>Veuillez vous connecter puis changer ce mot de passe des que possible.</p>
        """
        return subject, html

    def _render_appointment_confirm(self, data: Dict[str, Any]) -> tuple[str, str]:
        patient_name = data.get("patient_name") or "Patient"
        appointment_at = data.get("appointment_at") or datetime.utcnow().strftime("%Y-%m-%d %H:%M")
        appointment_type = data.get("appointment_type") or "Consultation"
        subject = "Confirmation de rendez-vous"
        html = f"""
        <h2>Rendez-vous confirme</h2>
        <p>Bonjour {patient_name},</p>
        <p>Votre rendez-vous de type <strong>{appointment_type}</strong> est programme pour <strong>{appointment_at}</strong>.</p>
        <p>Merci de vous presenter quelques minutes en avance.</p>
        """
        return subject, html

    def _render_lab_results_ready(self, data: Dict[str, Any]) -> tuple[str, str]:
        patient_name = data.get("patient_name") or "Patient"
        order_number = data.get("order_number") or "N/A"
        subject = "Resultats de laboratoire disponibles"
        html = f"""
        <h2>Vos resultats sont disponibles</h2>
        <p>Bonjour {patient_name},</p>
        <p>Les resultats lies a votre dossier <strong>{order_number}</strong> sont maintenant disponibles dans votre espace securise.</p>
        <p>Aucune information clinique detaillee n'est envoyee par email.</p>
        """
        return subject, html

    def _render_invoice_due(self, data: Dict[str, Any]) -> tuple[str, str]:
        patient_name = data.get("patient_name") or "Patient"
        invoice_number = data.get("invoice_number") or "N/A"
        due_date = data.get("due_date") or "a confirmer"
        amount = data.get("amount") or "0.00"
        subject = "Facture disponible"
        html = f"""
        <h2>Facture disponible</h2>
        <p>Bonjour {patient_name},</p>
        <p>La facture <strong>{invoice_number}</strong> d'un montant de <strong>{amount}</strong> est disponible.</p>
        <p>Date d'echeance: <strong>{due_date}</strong></p>
        """
        return subject, html

    def _render_patient_waiting(self, data: Dict[str, Any]) -> tuple[str, str]:
        patient_name = data.get("patient_name") or "Patient"
        checked_in_at = data.get("checked_in_at") or datetime.utcnow().strftime("%Y-%m-%d %H:%M")
        subject = "Patient en attente"
        html = f"""
        <h2>Patient en attente</h2>
        <p>Le patient <strong>{patient_name}</strong> a ete enregistre a <strong>{checked_in_at}</strong>.</p>
        <p>Vous pouvez commencer la prise en charge.</p>
        """
        return subject, html

    def _render_generic(self, data: Dict[str, Any]) -> tuple[str, str]:
        subject = data.get("subject") or "Notification SentryMed"
        html = f"<p>{data.get('message') or 'Notification SentryMed.'}</p>"
        return subject, html


email_service = EmailService()