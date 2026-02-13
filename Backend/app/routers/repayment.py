from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional
from app.auth.dependencies import get_current_user, AuthContext
from app.enums.role import Role
from app.services.repayment_service import RepaymentService
from app.utils.mongo_serializer import serialize_mongo
from pydantic import BaseModel, Field

router = APIRouter(
    prefix="/repayments",
    tags=["Repayments"]
)

service = RepaymentService()

class DigiPinOnlyRequest(BaseModel):
    digi_pin: str = Field(..., min_length=4, max_length=6)

# =====================================================
# LIST EMI SCHEDULE BY LOAN
# =====================================================
@router.get("/loan")
@router.get("/loan/{loan_id}")
async def get_emi_schedule(
    loan_id: Optional[str] = None,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    emis = await service.list_emis(
        user_id=auth.user_id,
        loan_id=loan_id
    )

    return {
        "loan_id": loan_id,
        "emis": emis
    }


# =====================================================
# PAY EMI
# =====================================================
@router.post("/emis/{emi_id}/pay", status_code=status.HTTP_200_OK)
async def pay_emi(
    emi_id: str,
    payload: DigiPinOnlyRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        return await service.pay_emi(
            emi_id=emi_id,
            user_id=auth.user_id,
            digi_pin=payload.digi_pin
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/summary/{loan_application_id}")
async def get_repayment_summary(
    loan_application_id: str,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        return await service.get_repayment_summary(auth.user_id, loan_application_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/loan/{loan_application_id}/pay-emi", status_code=status.HTTP_200_OK)
async def pay_next_emi(
    loan_application_id: str,
    payload: DigiPinOnlyRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        return await service.pay_next_emi(auth.user_id, loan_application_id, payload.digi_pin)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/loan/{loan_application_id}/pay-full", status_code=status.HTTP_200_OK)
async def pay_full_amount(
    loan_application_id: str,
    payload: DigiPinOnlyRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        return await service.pay_full_amount(auth.user_id, loan_application_id, payload.digi_pin)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/loan/{loan_application_id}/pay-interest", status_code=status.HTTP_200_OK)
async def pay_interest_only(
    loan_application_id: str,
    payload: DigiPinOnlyRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        return await service.pay_interest_only(auth.user_id, loan_application_id, payload.digi_pin)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# =====================================================
# REPAYMENT HISTORY (ALL EMIs)
# =====================================================
@router.get("/history")
async def get_repayment_history(
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    history = await service.list_repayments_by_user(auth.user_id)
    return serialize_mongo(history)
