from fastapi import APIRouter, Depends, HTTPException, status, Query

from app.auth.dependencies import get_current_user, AuthContext
from app.enums.role import Role
from app.services.admin_service import AdminService
from app.schemas.admin_manager import CreateManagerRequest
from app.schemas.admin_loan_escalation import AdminLoanDecisionRequest
from app.utils.mongo_serializer import serialize_mongo

router = APIRouter(prefix="/admin", tags=["Admin"])
service = AdminService()

# ========================
# ADMIN SELF
# ========================
@router.get("/me")
async def admin_me(auth: AuthContext = Depends(get_current_user)):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    return {
        "admin_id": auth.user_id,
        "role": "ADMIN"
    }

# ========================
# MANAGER MANAGEMENT
# ========================
@router.get("/managers")
async def list_managers(
    status: str | None = None,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    return await service.list_managers(status)



@router.post("/managers")
async def create_manager(
    payload: CreateManagerRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    await service.create_manager(payload)
    return {"message": "Manager created successfully"}


@router.put("/managers/{manager_id}")
async def update_manager(
    manager_id: str,
    payload: dict,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    await service.update_manager(manager_id, payload)
    return {"message": "Manager updated successfully"}


@router.patch("/managers/{manager_id}/disable")
async def disable_manager(
    manager_id: str,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    await service.disable_manager(manager_id)
    return {"message": "Manager disabled successfully"}

@router.patch("/managers/{manager_id}/enable")
async def enable_manager(
    manager_id: str,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    await service.enable_manager(manager_id)
    return {"message": "Manager enabled successfully"}



@router.delete("/managers/{manager_id}")
async def delete_manager(
    manager_id: str,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    await service.delete_manager(manager_id, admin_id=auth.user_id)
    return {"message": "Manager deleted successfully"}

# ========================
# USER OVERSIGHT (ADMIN → MANAGER)
# ========================
@router.get("/users")
async def list_users(auth: AuthContext = Depends(get_current_user)):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    return await service.list_users()


@router.post("/users/{user_id}/delete-request")
async def request_user_deletion(
    user_id: str,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    await service.request_user_deletion(
        user_id=user_id,
        admin_id=auth.user_id
    )

    return {"message": "User deletion request sent to bank manager"}

# ========================
# USER TRANSACTIONS
# ========================
@router.get("/users/{user_id}/transactions")
async def get_user_transactions(
    user_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    try:
        return await service.list_user_transactions(user_id=user_id,
            skip=skip,
            limit=limit)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

# ========================
# LOAN OVERSIGHT (ESCALATED ONLY)
# ========================
@router.get("/loans")
async def list_loans(auth: AuthContext = Depends(get_current_user)):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    loans = await service.list_loans()
    return serialize_mongo(loans)


@router.get("/loans/escalated")
async def get_escalated_loans(auth: AuthContext = Depends(get_current_user)):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    loans = await service.get_escalated_loans()
    return serialize_mongo(loans)


@router.post("/loans/{loan_id}/decision")
async def decide_escalated_loan(
    loan_id: str,
    payload: AdminLoanDecisionRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    try:
        await service.decide_escalated_loan(
            admin_id=auth.user_id,
            loan_id=loan_id,
            decision=payload.decision,
            reason=payload.reason
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    return {"message": "Admin decision applied to escalated loan"}
