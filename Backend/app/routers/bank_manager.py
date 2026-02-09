from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import Optional

from app.auth.dependencies import get_current_user, AuthContext
from app.enums.role import Role

from app.schemas.user_decision import UserApprovalDecisionRequest
from app.schemas.user_delete import (
    UserDeleteRequest,
    UserDeleteDecisionRequest
)

from app.services.bank_manager_service import BankManagerService


router = APIRouter(
    prefix="/manager/bank",
    tags=["Bank Manager"]
)

service = BankManagerService()

# ======================================================
# USER LIST (WITH DELETION VISIBILITY)
# ======================================================
@router.get("/users")
async def list_users(
    approval_status: Optional[str] = Query(None),
    kyc_status: Optional[str] = Query(None),
    deletion_requested: Optional[bool] = Query(None),
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.BANK_MANAGER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bank Manager access required"
        )

    return await service.list_users(
        approval_status=approval_status,
        kyc_status=kyc_status,
        deletion_requested=deletion_requested
    )


# ======================================================
# USER DETAILS
# ======================================================
@router.get("/users/{user_id}")
async def get_user_details(
    user_id: str,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.BANK_MANAGER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bank Manager access required"
        )

    try:
        return await service.get_user_details(user_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ======================================================
# USER KYC REVIEW
# ======================================================
@router.get("/users/{user_id}/kyc")
async def review_user_kyc(
    user_id: str,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.BANK_MANAGER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bank Manager access required"
        )

    try:
        return await service.get_user_kyc_details(user_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ======================================================
# USER APPROVAL / REJECTION
# ======================================================
@router.post("/users/{user_id}/decision")
async def decide_user(
    user_id: str,
    payload: UserApprovalDecisionRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.BANK_MANAGER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bank Manager access required"
        )

    try:
        await service.decide_user(
            manager_id=auth.user_id,
            user_id=user_id,
            decision=payload.decision,
            reason=payload.reason
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    return {
        "message": f"User {payload.decision.value.lower()} successfully"
    }


# ======================================================
# USER DELETION (DIRECT EXECUTION BY BANK MANAGER)
# ======================================================
@router.post("/users/{user_id}/delete")
async def delete_user(
    user_id: str,
    payload: UserDeleteRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.BANK_MANAGER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bank Manager access required"
        )

    try:
        await service.delete_user(
            manager_id=auth.user_id,
            user_id=user_id,
            reason=payload.reason
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    return {"message": "User deleted successfully"}


# ======================================================
# ADMIN → MANAGER USER DELETION ESCALATION
# ======================================================
@router.post("/users/{user_id}/delete/decision")
async def handle_user_deletion_escalation(
    user_id: str,
    payload: UserDeleteDecisionRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.BANK_MANAGER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bank Manager access required"
        )

    try:
        await service.handle_user_deletion_escalation(
            manager_id=auth.user_id,
            user_id=user_id,
            decision=payload.decision,
            reason=payload.reason
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    return {"message": "Deletion escalation processed"}
