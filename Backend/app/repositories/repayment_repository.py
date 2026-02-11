from datetime import datetime
from bson import ObjectId

from app.db.mongodb import db


class RepaymentRepository:
    def __init__(self):
        self.collection = db.loan_repayments

    async def list_by_loan(self, loan_id: str):
        cursor = self.collection.find(
            {"loan_id": ObjectId(loan_id)}
        ).sort("emi_number", 1)

        results = []
        async for emi in cursor:
            results.append(emi)

        return results

    async def list_paid_by_user(self, user_id: str):
        cursor = self.collection.find({
            "user_id": ObjectId(user_id),
            "status": "PAID"
        }).sort("paid_at", -1)

        result = []
        async for emi in cursor:
            result.append(emi)

        return result

    async def get_by_id(self, emi_id: str):
        if not ObjectId.is_valid(emi_id):
            return None
        return await self.collection.find_one(
            {"_id": ObjectId(emi_id)}
        )

    async def mark_paid(self, emi_id: str):
        return await self.collection.update_one(
            {"_id": ObjectId(emi_id)},
            {
                "$set": {
                    "status": "PAID",
                    "paid_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                }
            }
        )

    async def increment_attempt(self, emi_id: str):
        return await self.collection.update_one(
            {"_id": ObjectId(emi_id)},
            {
                "$inc": {"attempts": 1},
                "$set": {"updated_at": datetime.utcnow()}
            }
        )
