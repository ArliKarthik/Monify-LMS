from datetime import datetime
from bson import ObjectId
from bson.decimal128 import Decimal128
from app.repositories.user_repository import UserRepository
from app.auth.password import hash_password
from app.enums.role import Role
from app.enums.loan import LoanApplicationStatus
from app.schemas.loan_decision import LoanDecision

from app.repositories.manager_repository import ManagerRepository
from app.repositories.user_repository import UserRepository
from app.repositories.loan_application_repository import LoanApplicationRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.transaction_repository import TransactionRepository
from app.utils.mongo_serializer import serialize_mongo


class AdminService:
    def __init__(self):
        self.manager_repo = ManagerRepository()
        self.user_repo = UserRepository()
        self.loan_repo = LoanApplicationRepository()
        self.audit_repo = AuditLogRepository()
        self.tx_repo = TransactionRepository()
    def _convert_decimal(self, value):
        if isinstance(value, Decimal128):
            return float(value.to_decimal())
        return float(value) if value is not None else None

    # ========================
    # MANAGER MANAGEMENT
    # ========================
    async def create_manager(self, payload):
        if payload.role not in [Role.BANK_MANAGER, Role.LOAN_MANAGER]:
            raise ValueError("Invalid manager role")

        existing = await self.manager_repo.find_by_manager_id(payload.manager_id)
        if existing:
            raise ValueError("Manager ID already exists")

        manager_doc = {
            "manager_id": payload.manager_id,
            "name": payload.name,
            "phone": payload.phone,
            "role": payload.role,
            "password_hash": hash_password(payload.password),
            "status": "ACTIVE",
            "approved_by_admin": True,
            "created_at": datetime.utcnow()
        }

        await self.manager_repo.create(manager_doc)

    async def list_managers(self, status: str | None = None):
        query = {}
        if status:
            query["status"] = status

        cursor = self.manager_repo.collection.find(query)
        managers = []

        async for m in cursor:
            managers.append({
                "manager_id": m.get("manager_id"),
                "name": m.get("name"),
                "phone": m.get("phone"),
                "role": m.get("role"),
                "status": m.get("status"),
                "created_at": m.get("created_at").isoformat()
                if m.get("created_at") else None
            })

        return managers


    async def update_manager(self, manager_id: str, payload: dict):
        result = await self.manager_repo.collection.update_one(
            {"manager_id": manager_id},
            {"$set": payload}
        )
        if result.matched_count == 0:
            raise ValueError("Manager not found")

    async def disable_manager(self, manager_id: str):
        result = await self.manager_repo.collection.update_one(
            {"manager_id": manager_id},
            {"$set": {"status": "DISABLED", "updated_at": datetime.utcnow()}}
        )
        if result.matched_count == 0:
            raise ValueError("Manager not found")
        
    async def enable_manager(self, manager_id: str):
        result = await self.manager_repo.collection.update_one(
            {"manager_id": manager_id},
            {"$set": {"status": "ACTIVE", "updated_at": datetime.utcnow()}}
        )

        if result.matched_count == 0:
            raise ValueError("Manager not found")


    async def delete_manager(self, manager_id: str):
        result = await self.manager_repo.collection.delete_one(
            {"manager_id": manager_id}
        )
        if result.deleted_count == 0:
            raise ValueError("Manager not found")

    # ========================
    # USER OVERSIGHT
    # ========================
    async def list_users(self):
        cursor = self.user_repo.collection.find()
        users = []

        async for u in cursor:
            users.append({
                "user_id": str(u["_id"]),
                "name": u.get("name"),
                "phone": u.get("phone"),
                "kyc_status": u.get("kyc_status"),
                "approval_status": u.get("approval_status"),
                "deletion_requested": u.get("deletion_requested", False),
                "created_at": u.get("created_at").isoformat()
                if u.get("created_at") else None
            })

        return users

    async def request_user_deletion(self, user_id: str, admin_id: str):
        if not ObjectId.is_valid(user_id):
            raise ValueError("Invalid user ID")

        result = await self.user_repo.collection.update_one(
            {"_id": ObjectId(user_id)},
            {
                "$set": {
                    "deletion_requested": True,
                    "deletion_requested_by": ObjectId(admin_id),
                    "deletion_requested_at": datetime.utcnow()
                }
            }
        )

        if result.matched_count == 0:
            raise ValueError("User not found")

        await self.audit_repo.create({
            "actor_id": admin_id,
            "actor_role": "ADMIN",
            "action": "USER_DELETE_REQUESTED",
            "entity_type": "USER",
            "entity_id": user_id,
            "remarks": None,
            "timestamp": datetime.utcnow()
        })

    async def list_user_transactions(
        self,
        user_id: str,
        skip: int = 0,
        limit: int = 10
    ):
        if not ObjectId.is_valid(user_id):
            raise ValueError("Invalid user ID")

        user = await self.user_repo.find_by_id(user_id)
        if not user:
            raise ValueError("User not found")

        total = await self.tx_repo.count_by_user(user_id)

        transactions = await self.tx_repo.list_by_user(
            user_id=user_id,
            skip=skip,
            limit=limit
        )

        return {
            "transactions": serialize_mongo(transactions),
            "total": total,
            "skip": skip,
            "limit": limit,
        }


    # ========================
    # LOAN OVERSIGHT
    # ========================
    async def list_loans(self):
        cursor = self.loan_repo.collection.find()
        loans = []

        async for loan in cursor:
            loans.append({
                "loan_id": str(loan["_id"]),
                "user_id": str(loan.get("user_id")),
                "loan_status": loan.get("status"),
                "loan_amount": self._convert_decimal(loan.get("loan_amount")),
                "loan_type": loan.get("loan_type"),
                "tenure_months": loan.get("tenure_months"),
                "interest_rate": self._convert_decimal(loan.get("interest_rate")),
                "emi_preview": self._convert_decimal(loan.get("emi_preview")),
            })

        return loans



    async def get_escalated_loans(self):
        cursor = self.loan_repo.collection.find(
            {"escalated": True}
        )

        loans = []
        async for loan in cursor:
            user_doc = None
            try:
                user_doc = await self.user_repo.find_by_id(str(loan["user_id"]))
            except Exception:
                user_doc = None

            loans.append({
                "loan_id": str(loan["_id"]),
                "user_id": str(loan["user_id"]),
                "user_name": user_doc.get("name") if user_doc else None,
                "loan_status": loan.get("status"),
                "system_decision": loan.get("system_decision"),
                "escalated_reason": loan.get("escalated_reason"),
                "escalated_at": loan.get("escalated_at").isoformat()
                if loan.get("escalated_at") else None,
                "loan_amount": self._convert_decimal(loan.get("loan_amount")),
                "loan_type": loan.get("loan_type"),
                "tenure_months": loan.get("tenure_months"),
                "interest_rate": self._convert_decimal(loan.get("interest_rate")),
                "emi_preview": self._convert_decimal(loan.get("emi_preview")),
                "cibil_score": loan.get("cibil_score"),
                "decision_reason": loan.get("decision_reason"),
                "active_loan_id": str(loan.get("active_loan_id")) if loan.get("active_loan_id") else None,
                "applied_at": loan.get("applied_at"),
                "finalized_at": loan.get("finalized_at"),
                "disbursed": loan.get("disbursed", False),
                "disbursed_at": loan.get("disbursed_at")
            })

        return loans


    async def decide_escalated_loan(
    self,
    loan_id: str,
    decision: LoanDecision,
    reason: str | None,
    admin_id: str
):
        loan = await self.loan_repo.find_by_id(loan_id)
        if not loan:
            raise ValueError("Loan not found")

        if not loan.get("escalated", False):
            raise ValueError("Loan is not escalated to admin")

        new_status = (
            LoanApplicationStatus.APPROVED
            if decision == LoanDecision.APPROVE
            else LoanApplicationStatus.REJECTED
        )

        await self.loan_repo.collection.update_one(
            {"_id": ObjectId(loan_id)},
            {
                "$set": {
                    "status": new_status,
                    "admin_decision_reason": reason,
                    "admin_decided_at": datetime.utcnow(),
                    "admin_id": ObjectId(admin_id),
                    "escalated": False  # 🔒 close escalation
                }
            }
        )

        await self.audit_repo.create({
            "actor_id": admin_id,
            "actor_role": "ADMIN",
            "action": f"ADMIN_{decision.value}",
            "entity_type": "LOAN_APPLICATION",
            "entity_id": loan_id,
            "remarks": reason,
            "timestamp": datetime.utcnow()
        })
