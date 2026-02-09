from datetime import datetime
from bson import ObjectId

from app.auth.password import hash_password
from app.enums.role import Role
from app.enums.loan import LoanApplicationStatus
from app.schemas.loan_decision import LoanDecision

from app.repositories.manager_repository import ManagerRepository
from app.repositories.user_repository import UserRepository
from app.repositories.loan_application_repository import LoanApplicationRepository
from app.repositories.audit_log_repository import AuditLogRepository


class AdminService:
    def __init__(self):
        self.manager_repo = ManagerRepository()
        self.user_repo = UserRepository()
        self.loan_repo = LoanApplicationRepository()
        self.audit_repo = AuditLogRepository()

    # ========================
    # USER DELETION REQUEST
    # ========================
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
            "actor_id": str(admin_id),
            "actor_role": "ADMIN",
            "action": "USER_DELETE_REQUESTED",
            "entity_type": "USER",
            "entity_id": str(user_id),
            "remarks": None,
            "timestamp": datetime.utcnow()
        })
