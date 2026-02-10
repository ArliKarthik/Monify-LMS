from datetime import datetime, timedelta
from typing import Optional
 
from bson import ObjectId
 
from app.db.mongodb import db
from app.repositories.loan_application_repository import LoanApplicationRepository
from app.repositories.loan_repository import LoanRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.user_repository import UserRepository
 
from app.services.loan_application_service import calculate_emi
from app.enums.loan import LoanApplicationStatus, SystemDecision
from app.schemas.loan_decision import LoanDecision
 
 
class LoanManagerService:
 
    def __init__(self):
        self.loan_app_repo = LoanApplicationRepository()
        self.loan_repo = LoanRepository()
        self.audit_repo = AuditLogRepository()
        self.user_repo = UserRepository()
 
    # =====================================================
    # INTERNAL: CREATE ACTIVE LOAN + EMI SCHEDULE
    # =====================================================
    async def _create_active_loan_and_emis(
        self,
        loan_app: dict,
        interest_rate,
        tenure_months: int
    ):
        principal = float(loan_app["loan_amount"].to_decimal())
 
        rate = (
            float(interest_rate.to_decimal())
            if hasattr(interest_rate, "to_decimal")
            else float(interest_rate)
        )
 
        emi_amount = calculate_emi(principal, rate, tenure_months)
 
        active_loan_id = await self.loan_repo.create({
            "loan_application_id": loan_app["_id"],
            "user_id": loan_app["user_id"],
            "loan_amount": loan_app["loan_amount"],
            "interest_rate": rate,
            "tenure_months": tenure_months,
            "emi_amount": emi_amount,
            "status": "ACTIVE",
            "created_at": datetime.utcnow()
        })
 
        due_date = datetime.utcnow()
        for i in range(1, tenure_months + 1):
            due_date += timedelta(days=30)
            await db.loan_repayments.insert_one({
                "loan_id": active_loan_id,
                "user_id": loan_app["user_id"],
                "emi_number": i,
                "emi_amount": emi_amount,
                "due_date": due_date,
                "status": "PENDING",
                "attempts": 0,
                "created_at": datetime.utcnow()
            })
 
        await self.loan_app_repo.collection.update_one(
            {"_id": loan_app["_id"]},
            {
                "$set": {
                    "active_loan_id": active_loan_id,
                    "emi_created_at": datetime.utcnow()
                }
            }
        )
 
        return active_loan_id, emi_amount
 
 
    # =====================================================
    # LIST ALL LOAN APPLICATIONS
    # =====================================================
    async def list_loans(self, system_decision: Optional[str] = None):
        query = {}
        if system_decision:
            query["system_decision"] = system_decision
 
        cursor = self.loan_app_repo.collection.find(query)
 
        result = []
        async for loan in cursor:
            result.append({
                "loan_application_id": str(loan["_id"]),
                "user_id": str(loan["user_id"]),
                "loan_amount": float(loan["loan_amount"].to_decimal()),
                "system_decision": loan.get("system_decision"),
                "status": loan.get("status"),
                "active_loan_id": str(loan.get("active_loan_id"))
                if loan.get("active_loan_id") else None,
                "created_at": loan.get("applied_at")
            })
 
        return result
 
    # =====================================================
    # MANUAL DECISION (APPROVAL / REJECTION)
    # =====================================================
    async def decide_loan(
        self,
        loan_id: str,
        manager_id: str,
        decision: LoanDecision,
        reason: Optional[str]
    ):
        loan = await self.loan_app_repo.find_by_id(loan_id)
        if not loan:
            raise ValueError("Loan not found")
 
        if loan["system_decision"] != SystemDecision.MANUAL_REVIEW:
            raise ValueError("Only MANUAL_REVIEW loans can be manually decided")
 
        if decision == LoanDecision.REJECT:
            await self.loan_app_repo.collection.update_one(
                {"_id": ObjectId(loan_id)},
                {
                    "$set": {
                        "status": LoanApplicationStatus.REJECTED,
                        "decision_reason": reason,
                        "decided_by": ObjectId(manager_id),
                        "decided_at": datetime.utcnow()
                    }
                }
            )
            return
 
        # ✅ MANUAL APPROVAL → CREATE EMI IMMEDIATELY
        await self.loan_app_repo.collection.update_one(
            {"_id": ObjectId(loan_id)},
            {
                "$set": {
                    "status": LoanApplicationStatus.APPROVED,
                    "decided_by": ObjectId(manager_id),
                    "decided_at": datetime.utcnow()
                }
            }
        )
 
        await self._create_active_loan_and_emis(
            loan,
            interest_rate=loan["interest_rate"],
            tenure_months=loan["tenure_months"]
        )
 
    # =====================================================
    # AUTO APPROVED CONFIRMATION
    # =====================================================
    async def confirm_auto_approved(self, loan_id: str, manager_id: str):
        loan = await self.loan_app_repo.find_by_id(loan_id)
        if not loan:
            raise ValueError("Loan not found")
 
        if loan["system_decision"] != SystemDecision.AUTO_APPROVED:
            raise ValueError("Loan is not auto-approved")
 
        if loan.get("status") == LoanApplicationStatus.APPROVED:
            raise ValueError("Loan already approved")
 
        await self.loan_app_repo.collection.update_one(
            {"_id": ObjectId(loan_id)},
            {
                "$set": {
                    "status": LoanApplicationStatus.APPROVED,
                    "confirmed_by": ObjectId(manager_id),
                    "confirmed_at": datetime.utcnow()
                }
            }
        )
 
        # ✅ AUTO APPROVAL → CREATE EMI IMMEDIATELY
        await self._create_active_loan_and_emis(
            loan,
            interest_rate=loan["interest_rate"],
            tenure_months=loan["tenure_months"]
        )
 
    # =====================================================
    # FINALIZE LOAN (ONLY ESCALATED LOANS)
    # =====================================================
    async def finalize_loan(
        self,
        loan_id: str,
        manager_id: str
    ):
        loan_app = await self.loan_app_repo.find_by_id(loan_id)
        if not loan_app:
            raise ValueError("Loan application not found")
 
        if not loan_app.get("escalated", False):
            raise ValueError("Only escalated loans require finalization")
 
        if loan_app["status"] != LoanApplicationStatus.APPROVED:
            raise ValueError("Loan must be approved before finalization")
 
        await self.loan_app_repo.collection.update_one(
            {"_id": ObjectId(loan_id)},
            {
                "$set": {
                    "status": LoanApplicationStatus.FINALIZED,
                    "finalized_by": ObjectId(manager_id),
                    "finalized_at": datetime.utcnow()
                }
            }
        )
 
        await self.audit_repo.create({
            "actor_id": manager_id,
            "actor_role": "LOAN_MANAGER",
            "action": "ESCALATED_LOAN_FINALIZED",
            "entity_type": "LOAN_APPLICATION",
            "entity_id": loan_id,
            "timestamp": datetime.utcnow()
        })
 
        return {"message": "Escalated loan finalized successfully"}
 
    # =====================================================
    # LIST FINALIZED LOANS
    # =====================================================
    async def list_finalized_loans(self):
        cursor = self.loan_app_repo.collection.find({
            "status": LoanApplicationStatus.FINALIZED
        })
 
        result = []
        async for loan in cursor:
            result.append({
                "loan_application_id": str(loan["_id"]),
                "active_loan_id": str(loan.get("active_loan_id"))
                if loan.get("active_loan_id") else None,
                "user_id": str(loan["user_id"]),
                "loan_amount": float(loan["loan_amount"].to_decimal()),
                "finalized_at": loan.get("finalized_at"),
                "finalized_by": str(loan.get("finalized_by"))
                if loan.get("finalized_by") else None
            })
 
        return result
   
    # =====================================================
# LIST LOANS READY FOR FINALIZATION
# (ONLY ESCALATED + APPROVED)
# =====================================================
    async def list_loans_ready_for_finalization(self):
        cursor = self.loan_app_repo.collection.find({
            "escalated": True,
            "status": LoanApplicationStatus.APPROVED
        })
 
        result = []
        async for loan in cursor:
            result.append({
                "loan_application_id": str(loan["_id"]),
                "user_id": str(loan["user_id"]),
                "loan_amount": float(loan["loan_amount"].to_decimal()),
                "system_decision": loan.get("system_decision"),
                "status": loan.get("status"),
                "active_loan_id": str(loan.get("active_loan_id"))
                if loan.get("active_loan_id") else None,
                "escalated_reason": loan.get("escalated_reason"),
                "escalated_at": loan.get("escalated_at")
            })
 
        return result
 
    # =====================================================
# LIST ESCALATED LOANS (ALL STATUSES)
# =====================================================
    async def list_escalated_loans(self):
        cursor = self.loan_app_repo.collection.find({
            "escalated": True
        })
 
        result = []
        async for loan in cursor:
            result.append({
                "loan_application_id": str(loan["_id"]),
                "user_id": str(loan["user_id"]),
                "loan_amount": float(loan["loan_amount"].to_decimal()),
                "system_decision": loan.get("system_decision"),
                "status": loan.get("status"),
                "active_loan_id": str(loan.get("active_loan_id"))
                if loan.get("active_loan_id") else None,
                "escalated_reason": loan.get("escalated_reason"),
                "escalated_at": loan.get("escalated_at"),
                "finalized_at": loan.get("finalized_at")
            })
 
        return result