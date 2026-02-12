from app.repositories.account_repository import AccountRepository
from app.repositories.transaction_repository import TransactionRepository
from app.repositories.repayment_repository import RepaymentRepository
from app.db.mongodb import db
from bson import ObjectId
from app.utils.mongo_serializer import serialize_mongo
from typing import Optional

class RepaymentService:
    def __init__(self):
        self.account_repo = AccountRepository()
        self.tx_repo = TransactionRepository()
        self.repayment_repo = RepaymentRepository()

    async def list_emis(self, user_id: str, loan_id: Optional[str] = None):

        if loan_id:
            emis = await self.repayment_repo.list_by_user_and_loan(
                user_id=user_id,
                loan_id=loan_id
            )
        else:
            emis = await self.repayment_repo.list_by_user(user_id)

        return serialize_mongo(emis)


    async def list_repayments_by_user(self, user_id: str):
        emis = await self.repayment_repo.list_paid_by_user(user_id)
        return serialize_mongo(emis)

    async def pay_emi(self, emi_id: str, user_id: str):
        emi = await self.repayment_repo.get_by_id(emi_id)
        if not emi:
            raise ValueError("EMI not found")

        if emi["status"] == "PAID":
            raise ValueError("EMI already paid")

        account = await self.account_repo.get_by_user_id(user_id)
        if not account:
            raise ValueError("Account not found")

        emi_amount = float(emi["emi_amount"])

        if account["balance"] < emi_amount:
            await self.repayment_repo.increment_attempt(emi_id)
            raise ValueError("Insufficient balance")

        # 1️⃣ Debit balance
        new_balance = account["balance"] - emi_amount
        await self.account_repo.update_balance(user_id, new_balance)

        # 2️⃣ Mark EMI paid
        await self.repayment_repo.mark_paid(emi_id)

        # 3️⃣ Ledger entry
        await self.tx_repo.create(
            user_id=user_id,
            tx_type="DEBIT",
            amount=emi_amount,
            reference="EMI_PAYMENT",
            loan_id=str(emi["loan_id"]),
            emi_number=emi["emi_number"],
            balance_after=new_balance
        )

        return {
            "message": "EMI paid successfully",
            "remaining_balance": new_balance
        }
