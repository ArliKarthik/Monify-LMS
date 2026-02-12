from datetime import datetime

from app.repositories.account_repository import AccountRepository
from app.repositories.transaction_repository import TransactionRepository
from app.utils.mongo_serializer import serialize_mongo

class AccountService:
    def __init__(self):
        self.account_repo = AccountRepository()
        self.tx_repo = TransactionRepository()

    async def get_balance(self, user_id: str):
        account = await self.account_repo.get_by_user_id(user_id)
        if not account:
            raise ValueError("Account not found")

        return {
            "balance": account["balance"],
            "updated_at": account["updated_at"]
        }

    async def deposit(self, user_id: str, amount: float):
        if amount <= 0:
            raise ValueError("Deposit amount must be positive")

        account = await self.account_repo.get_by_user_id(user_id)
        if not account:
            raise ValueError("Account not found")

        new_balance = account["balance"] + amount

        await self.account_repo.update_balance(user_id, new_balance)

        await self.tx_repo.create(
            user_id=user_id,
            tx_type="CREDIT",
            amount=amount,
            reference="DEPOSIT",
            balance_after=new_balance
        )

        return {
            "message": "Amount deposited successfully",
            "balance": new_balance
        }

    async def withdraw(self, user_id: str, amount: float):
        if amount <= 0:
            raise ValueError("Withdraw amount must be positive")

        account = await self.account_repo.get_by_user_id(user_id)
        if not account:
            raise ValueError("Account not found")

        if account["balance"] < amount:
            raise ValueError("Insufficient balance")

        new_balance = account["balance"] - amount
        await self.account_repo.update_balance(user_id, new_balance)

        await self.tx_repo.create(
            user_id=user_id,
            tx_type="DEBIT",
            amount=amount,
            reference="WITHDRAW",
            balance_after=new_balance
        )

        return {
            "message": "Amount withdrawn successfully",
            "balance": new_balance
        }

    async def list_transactions(self, user_id: str, limit: int = 50):
        transactions = await self.tx_repo.list_by_user(user_id, limit)
        return serialize_mongo(transactions)
