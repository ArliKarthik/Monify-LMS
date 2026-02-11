from pydantic import BaseModel, Field
from typing import Optional


# =========================
# USER REGISTRATION
# =========================
class UserRegisterRequest(BaseModel):
    name: str
    phone: str
    aadhaar: str = Field(..., min_length=12, max_length=12)
    password: str


class UserRegisterResponse(BaseModel):
    user_id: str
    message: str


# =========================
# USER LOGIN (FLEXIBLE)
# =========================
class UserLoginRequest(BaseModel):
    aadhaar: Optional[str] = Field(None, min_length=12, max_length=12)
    password: Optional[str] = None
    digi_pin: Optional[str] = Field(None, min_length=4, max_length=6)


# =========================
# TOKEN RESPONSE
# =========================
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
