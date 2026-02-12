from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth.dependencies import get_current_user, AuthContext
from app.enums.role import Role
from app.services.account_service import AccountService
from app.utils.mongo_serializer import serialize_mongo

router = APIRouter(
    prefix="/accounts",
    tags=["Accounts"]
)

service = AccountService()


# =========================
# GET MY BALANCE
# =========================
@router.get("/me")
async def get_my_account(
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        return await service.get_balance(auth.user_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# =========================
# DEPOSIT MONEY
# =========================
@router.post("/deposit", status_code=status.HTTP_200_OK)
async def deposit_money(
    amount: float = Query(..., gt=0),
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        return await service.deposit(auth.user_id, amount)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# =========================
# WITHDRAW MONEY
# =========================
@router.post("/withdraw", status_code=status.HTTP_200_OK)
async def withdraw_money(
    amount: float = Query(..., gt=0),
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        return await service.withdraw(auth.user_id, amount)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# =========================
# TRANSACTION HISTORY
# =========================
@router.get("/transactions")
async def get_transactions(
    limit: int = Query(50, ge=1, le=200),
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    txs = await service.list_transactions(auth.user_id, limit)
    return serialize_mongo(txs)
