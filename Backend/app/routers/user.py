from fastapi import APIRouter, Depends, HTTPException, status
from app.auth.dependencies import get_current_user, AuthContext
from app.enums.role import Role
from app.services.user_service import UserService
from app.schemas.user_kyc import UserKYCRequest, UserProfileUpdate
from app.schemas.user_pin import DigiPinRequest

router = APIRouter()
service = UserService()


# =========================
# GET MY PROFILE
# =========================
@router.get("/me")
async def get_my_profile(
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    user = await service.get_user_by_id(auth.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return user


# =========================
# SUBMIT KYC
# =========================
@router.post("/me/kyc", status_code=200)
async def submit_kyc(
    payload: UserKYCRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        await service.submit_kyc(auth.user_id, payload)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    return {"message": "KYC completed successfully"}


# =========================
# SET DIGI PIN (OPTIONAL)
# =========================
@router.post("/me/digi-pin", status_code=200)
async def set_digi_pin(
    payload: DigiPinRequest,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        await service.set_digi_pin(auth.user_id, payload.aadhaar, payload.digi_pin)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    return {"message": "Digi PIN set successfully"}


# =========================
# GET FULL DETAILS
# =========================
@router.get("/me/details")
async def get_my_full_details(
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    return await service.get_user_full_details(auth.user_id)


# =========================
# UPDATE PROFILE
# =========================
@router.put("/me/profile-update", status_code=200)
async def update_my_profile(
    payload: UserProfileUpdate,
    auth: AuthContext = Depends(get_current_user)
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        await service.update_profile(auth.user_id, payload)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    return {"message": "Profile updated successfully"}
