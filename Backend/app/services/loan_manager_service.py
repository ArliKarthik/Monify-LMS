from datetime import datetime, timedelta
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
    # LIST ALL LOAN APPLICATIONS
    # =====================================================
    async def list_loans(self, system_decision=None):
        query = {}
        if system_decision:
            query["system_decision"] = system_decision

        cursor = self.loan_app_repo.collection.find(query)

        result = []
        async for loan in cursor:
            result.append({
                "loan_id": str(loan["_id"]),
                "user_id": str(loan["user_id"]),
                "loan_amount": float(loan["loan_amount"].to_decimal()),
                "system_decision": loan.get("system_decision"),
                "status": loan.get("status"),
                "escalated": loan.get("escalated", False),
                "created_at": loan.get("applied_at")
            })

        return result

    # =====================================================
    # LIST LOANS READY FOR FINALIZATION
    # (APPROVED loans only)
    # =====================================================
    async def list_loans_ready_for_finalization(self):
        cursor = self.loan_app_repo.collection.find({
            "status": LoanApplicationStatus.APPROVED,
            "system_decision": {
        "$in": [
            SystemDecision.AUTO_APPROVED,
            SystemDecision.MANUAL_REVIEW
        ]
    }
})

        result = []
        async for loan in cursor:
            result.append({
                "loan_id": str(loan["_id"]),
                "user_id": str(loan["user_id"]),
                "loan_amount": float(loan["loan_amount"].to_decimal()),
                "system_decision": loan.get("system_decision"),
                "status": loan.get("status")
            })

        return result

    # =====================================================
    # MANUAL DECISION
    # =====================================================
    async def decide_loan(
        self,
        loan_id: str,
        manager_id: str,
        decision: LoanDecision,
        reason: str | None
    ):
        loan = await self.loan_app_repo.find_by_id(loan_id)
        if not loan:
            raise ValueError("Loan not found")

        if loan["system_decision"] != SystemDecision.MANUAL_REVIEW:
            raise ValueError("Only MANUAL_REVIEW loans can be manually decided")

        status = (
            LoanApplicationStatus.APPROVED
            if decision == LoanDecision.APPROVE
            else LoanApplicationStatus.REJECTED
        )

        await self.loan_app_repo.collection.update_one(
            {"_id": ObjectId(loan_id)},
            {
                "$set": {
                    "status": status,
                    "decision_reason": reason,
                    "decided_by": ObjectId(manager_id),
                    "decided_at": datetime.utcnow()
                }
            }
        )

    # =====================================================
    # AUTO DECISION CONFIRMATION
    # =====================================================
    async def confirm_auto_approved(self, loan_id: str, manager_id: str):
        loan = await self.loan_app_repo.find_by_id(loan_id)
        if not loan:
            raise ValueError("Loan not found")

        # ❌ Block manual review loans explicitly
        if loan["system_decision"] == SystemDecision.MANUAL_REVIEW:
            raise ValueError("Manual review loan cannot be auto-approved")

        if loan["system_decision"] != SystemDecision.AUTO_APPROVED:
            raise ValueError("Loan is not system auto-approved")

        # ❌ Prevent re-confirmation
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
    

    async def confirm_auto_rejected(self, loan_id: str, manager_id: str):
        loan = await self.loan_app_repo.find_by_id(loan_id)
        if not loan:
            raise ValueError("Loan not found")

        # ❌ Block manual review loans explicitly
        if loan["system_decision"] == SystemDecision.MANUAL_REVIEW:
            raise ValueError("Manual review loan cannot be auto-rejected")

        if loan["system_decision"] != SystemDecision.AUTO_REJECTED:
            raise ValueError("Loan is not system auto-rejected")

        # ❌ Prevent re-confirmation
        if loan.get("status") == LoanApplicationStatus.REJECTED:
            raise ValueError("Loan already rejected")

        await self.loan_app_repo.collection.update_one(
            {"_id": ObjectId(loan_id)},
            {
                "$set": {
                    "status": LoanApplicationStatus.REJECTED,
                    "confirmed_by": ObjectId(manager_id),
                    "confirmed_at": datetime.utcnow(),
                    "decision_reason": "Auto rejected by system"
                }
            }
        )


    # =====================================================
    # ESCALATION (LOAN MANAGER → ADMIN)
    # =====================================================
    async def escalate_to_admin(self, loan_id: str, manager_id: str, reason: str):
        loan = await self.loan_app_repo.find_by_id(loan_id)
        if not loan:
            raise ValueError("Loan application not found")

        await self.loan_app_repo.collection.update_one(
            {"_id": ObjectId(loan_id)},
            {
                "$set": {
                    "escalated": True,
                    "escalated_reason": reason,
                    "escalated_by": ObjectId(manager_id),
                    "escalated_at": datetime.utcnow()
                }
            }
        )

    # =====================================================
    # FINALIZE LOAN
    # =====================================================
    async def finalize_loan(
        self,
        loan_id: str,
        interest_rate: float,
        tenure_months: int,
        manager_id: str
    ):
        loan_app = await self.loan_app_repo.find_by_id(loan_id)
        if not loan_app:
            raise ValueError("Loan application not found")

        if loan_app["status"] != LoanApplicationStatus.APPROVED:
            raise ValueError("Only approved loans can be finalized")

        principal = float(loan_app["loan_amount"].to_decimal())
        emi_amount = calculate_emi(principal, interest_rate, tenure_months)

        # 1️⃣ Create ACTIVE LOAN
        active_loan_id = await self.loan_repo.create({
            "loan_application_id": loan_app["_id"],
            "user_id": loan_app["user_id"],
            "loan_amount": loan_app["loan_amount"],
            "interest_rate": interest_rate,
            "tenure_months": tenure_months,
            "emi_amount": emi_amount,
            "status": "ACTIVE",
            "created_at": datetime.utcnow()
        })

        # 2️⃣ EMI Schedule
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

        # 3️⃣ Lock Loan Application
        await self.loan_app_repo.collection.update_one(
            {"_id": ObjectId(loan_id)},
            {
                "$set": {
                    "status": "FINALIZED",
                    "finalized_by": ObjectId(manager_id),
                    "finalized_at": datetime.utcnow()
                }
            }
        )

        # 4️⃣ Audit log
        await self.audit_repo.create({
            "actor_id": manager_id,
            "actor_role": "LOAN_MANAGER",
            "action": "LOAN_FINALIZED",
            "entity_type": "LOAN_APPLICATION",
            "entity_id": loan_id,
            "remarks": f"EMI {emi_amount}",
            "timestamp": datetime.utcnow()
        })

        return {"message": "Loan finalized successfully"}

    # =====================================================
    # LIST ESCALATED LOANS
    # =====================================================
    async def list_escalated_loans(self):
        cursor = self.loan_app_repo.collection.find({"escalated": True})

        result = []
        async for loan in cursor:
            result.append({
                "loan_id": str(loan["_id"]),
                "user_id": str(loan["user_id"]),
                "loan_amount": float(loan["loan_amount"].to_decimal()),
                "system_decision": loan.get("system_decision"),
                "escalated_reason": loan.get("escalated_reason"),
                "escalated_at": loan.get("escalated_at"),
                "status": loan.get("status")
            })

        return result

    # =====================================================
    # LIST FINALIZED LOANS
    # =====================================================
    async def list_finalized_loans(self):
        cursor = self.loan_app_repo.collection.find({"status": "FINALIZED"})

        result = []
        async for loan in cursor:
            result.append({
                "loan_id": str(loan["_id"]),
                "user_id": str(loan["user_id"]),
                "loan_amount": float(loan["loan_amount"].to_decimal()),
                "finalized_at": loan.get("finalized_at"),
                "finalized_by": loan.get("finalized_by")
            })

        return result
