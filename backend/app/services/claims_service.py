from uuid import UUID
from typing import List, Optional
from datetime import datetime
from sqlmodel import Session, select
from fastapi import HTTPException

from app.models.claims import InsuranceClaim, ClaimStatus
from app.schemas.claims import ClaimCreate, ClaimUpdate, ClaimStatusUpdate

class ClaimsService:
    def __init__(self, session: Session):
        self.session = session

    def _generate_claim_number(self) -> str:
        ts = int(datetime.utcnow().timestamp())
        return f"CLM-{ts}"

    def create_claim(
        self, 
        tenant_id: UUID, 
        user_id: UUID, 
        data: ClaimCreate
    ) -> InsuranceClaim:
        claim = InsuranceClaim(
            tenant_id=tenant_id,
            patient_id=data.patient_id,
            encounter_id=data.encounter_id,
            invoice_id=data.invoice_id,
            insurance_provider=data.insurance_provider,
            policy_number=data.policy_number,
            member_id=data.member_id,
            claim_number=self._generate_claim_number(),
            claim_type=data.claim_type,
            status=ClaimStatus.DRAFT,
            amount_claimed=data.amount_claimed,
            service_date=data.service_date,
            diagnosis_codes=data.diagnosis_codes,
            procedure_codes=data.procedure_codes,
            notes=data.notes,
            created_by_id=user_id
        )
        self.session.add(claim)
        self.session.commit()
        self.session.refresh(claim)
        return claim

    def get_claim(self, tenant_id: UUID, claim_id: UUID) -> InsuranceClaim:
        claim = self.session.get(InsuranceClaim, claim_id)
        if not claim or claim.tenant_id != tenant_id:
            raise HTTPException(status_code=404, detail="Claim not found")
        return claim

    def list_claims(
        self, 
        tenant_id: UUID,
        patient_id: Optional[UUID] = None,
        status: Optional[str] = None,
        skip: int = 0,
        limit: int = 50
    ) -> List[InsuranceClaim]:
        stmt = select(InsuranceClaim).where(InsuranceClaim.tenant_id == tenant_id)
        if patient_id:
            stmt = stmt.where(InsuranceClaim.patient_id == patient_id)
        if status:
            stmt = stmt.where(InsuranceClaim.status == status)
        stmt = stmt.order_by(InsuranceClaim.created_at.desc()).offset(skip).limit(limit)
        return self.session.exec(stmt).all()

    def update_claim(
        self, 
        tenant_id: UUID, 
        claim_id: UUID, 
        data: ClaimUpdate
    ) -> InsuranceClaim:
        claim = self.get_claim(tenant_id, claim_id)
        if claim.status not in [ClaimStatus.DRAFT, ClaimStatus.PENDING]:
            raise HTTPException(
                status_code=400, 
                detail="Cannot update claim in current status"
            )
        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(claim, key, value)
        claim.updated_at = datetime.utcnow()
        self.session.add(claim)
        self.session.commit()
        self.session.refresh(claim)
        return claim

    def update_status(
        self, 
        tenant_id: UUID, 
        claim_id: UUID, 
        data: ClaimStatusUpdate
    ) -> InsuranceClaim:
        claim = self.get_claim(tenant_id, claim_id)
        
        # Status transition validation
        valid_transitions = {
            ClaimStatus.DRAFT: [ClaimStatus.SUBMITTED],
            ClaimStatus.SUBMITTED: [ClaimStatus.PENDING, ClaimStatus.DENIED],
            ClaimStatus.PENDING: [ClaimStatus.APPROVED, ClaimStatus.DENIED],
            ClaimStatus.APPROVED: [ClaimStatus.PAID],
            ClaimStatus.DENIED: [ClaimStatus.SUBMITTED],  # Allow resubmission
            ClaimStatus.PAID: []  # Terminal state
        }
        
        current_status = ClaimStatus(claim.status)
        new_status = ClaimStatus(data.status)
        
        if new_status not in valid_transitions.get(current_status, []):
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid status transition: {current_status} -> {new_status}"
            )
        
        claim.status = new_status
        
        if new_status == ClaimStatus.SUBMITTED:
            claim.submitted_at = datetime.utcnow()
        elif new_status in [ClaimStatus.APPROVED, ClaimStatus.DENIED]:
            claim.processed_at = datetime.utcnow()
            if data.amount_approved is not None:
                claim.amount_approved = data.amount_approved
            if data.denial_reason:
                claim.denial_reason = data.denial_reason
        elif new_status == ClaimStatus.PAID:
            claim.amount_paid = claim.amount_approved or claim.amount_claimed
        
        claim.updated_at = datetime.utcnow()
        self.session.add(claim)
        self.session.commit()
        self.session.refresh(claim)
        return claim

    def delete_claim(self, tenant_id: UUID, claim_id: UUID) -> dict:
        claim = self.get_claim(tenant_id, claim_id)
        if claim.status != ClaimStatus.DRAFT:
            raise HTTPException(
                status_code=400, 
                detail="Only draft claims can be deleted"
            )
        self.session.delete(claim)
        self.session.commit()
        return {"status": "deleted", "id": str(claim_id)}
