from datetime import datetime
from bson import ObjectId

from app.db.mongodb import db


class AccountRepository:
    def __init__(self):
        self.collection = db.accounts

    async def create_account(self, user_id: str):
        doc = {
            "user_id": ObjectId(user_id),
            "balance": 0.0,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        result = await self.collection.insert_one(doc)
        return result.inserted_id

    async def get_by_user_id(self, user_id: str):
        if not ObjectId.is_valid(user_id):
            return None
        return await self.collection.find_one({"user_id": ObjectId(user_id)})

    async def update_balance(self, user_id: str, new_balance: float):
        return await self.collection.update_one(
            {"user_id": ObjectId(user_id)},
            {
                "$set": {
                    "balance": float(new_balance),
                    "updated_at": datetime.utcnow()
                }
            }
        )

    async def exists(self, user_id: str) -> bool:
        doc = await self.collection.find_one(
            {"user_id": ObjectId(user_id)},
            {"_id": 1}
        )
        return doc is not None
