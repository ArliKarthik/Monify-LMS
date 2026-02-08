from datetime import datetime, time, date
from app.repositories.user_repository import UserRepository
from app.auth.password import hash_password, verify_password
from app.auth.security import create_access_token
from app.enums.user import KYCStatus, UserApprovalStatus
from app.enums.role import Role


class UserService:
    def __init__(self):
        self.repo = UserRepository()

    # =====================================================
    # USER REGISTRATION
    # =====================================================
    async def register_user(self, payload):
        if await self.repo.find_by_phone(payload.phone):
            raise ValueError("Phone number already registered")

        existing_aadhaar = await self.repo.collection.find_one(
            {"aadhaar": payload.aadhaar}
        )
        if existing_aadhaar:
            raise ValueError("Aadhaar already registered")

        user_doc = {
            "name": payload.name,
            "phone": payload.phone,
            "aadhaar": payload.aadhaar,
            "password_hash": hash_password(payload.password),

            "kyc_status": KYCStatus.PENDING,
            "approval_status": UserApprovalStatus.PENDING,
            "is_minor": False,

            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }

        user_id = await self.repo.create(user_doc)
        return str(user_id)

    # =====================================================
    # FLEXIBLE LOGIN
    # Aadhaar + Password  OR  DigiPIN only
    # =====================================================
    async def login_user_flexible(
        self,
        aadhaar: str | None,
        password: str | None,
        digi_pin: str | None
    ):
        # 🔐 DigiPIN-only login
        if digi_pin and digi_pin.strip():
            user = await self.repo.collection.find_one(
                {"digi_pin_hash": {"$exists": True}}
            )

            if not user or not verify_password(digi_pin, user["digi_pin_hash"]):
                raise ValueError("Invalid Digi PIN")

        # 🔐 Aadhaar + Password login
        else:
            if not aadhaar or not password:
                raise ValueError("Aadhaar and password required")

            user = await self.repo.collection.find_one({"aadhaar": aadhaar})
            if not user or not verify_password(password, user["password_hash"]):
                raise ValueError("Invalid Aadhaar or password")

        # ✅ Login allowed before approval (for KYC)
        return create_access_token(
            subject=str(user["_id"]),
            role=Role.USER
        )

    # =====================================================
    # BASIC USER PROFILE
    # =====================================================
    async def get_user_by_id(self, user_id: str):
        user = await self.repo.find_by_id(user_id)
        if not user:
            return None

        return {
            "user_id": str(user["_id"]),
            "name": user["name"],
            "phone": user["phone"],
            "kyc_status": user["kyc_status"],
            "approval_status": user["approval_status"],
            "is_minor": user.get("is_minor", False),
            "created_at": user["created_at"].isoformat()
        }

    # =====================================================
    # KYC SUBMISSION
    # =====================================================
    async def submit_kyc(self, user_id: str, payload):
        user = await self.repo.find_by_id(user_id)
        if not user:
            raise ValueError("User not found")

        if user["kyc_status"] == KYCStatus.COMPLETED:
            raise ValueError("KYC already completed")

        today = date.today()
        age = today.year - payload.dob.year - (
            (today.month, today.day) < (payload.dob.month, payload.dob.day)
        )
        is_minor = age < 18

        update_data = {
            "pan": payload.pan,
            "dob": datetime.combine(payload.dob, time.min),
            "gender": payload.gender,
            "occupation": payload.occupation,
            "address": payload.address.dict(),

            "is_minor": is_minor,
            "kyc_status": KYCStatus.COMPLETED,
            "updated_at": datetime.utcnow()
        }

        await self.repo.update_kyc(user_id, update_data)

    # =====================================================
    # DIGI PIN SETUP (OPTIONAL)
    # =====================================================
    async def set_digi_pin(self, user_id: str, digi_pin: str):
        user = await self.repo.find_by_id(user_id)
        if not user:
            raise ValueError("User not found")

        if user["approval_status"] != UserApprovalStatus.APPROVED:
            raise ValueError("User not approved")

        if user.get("digi_pin_hash"):
            raise ValueError("Digi PIN already set")

        await self.repo.collection.update_one(
            {"_id": user["_id"]},
            {
                "$set": {
                    "digi_pin_hash": hash_password(digi_pin),
                    "digi_pin_set_at": datetime.utcnow()
                }
            }
        )

    # =====================================================
    # FULL USER DETAILS
    # =====================================================
    async def get_user_full_details(self, user_id: str):
        user = await self.repo.find_by_id(user_id)
        if not user:
            raise ValueError("User not found")

        return {
            "user_id": str(user["_id"]),
            "name": user.get("name"),
            "phone": user.get("phone"),
            "created_at": user["created_at"].isoformat(),

            "kyc_status": user.get("kyc_status"),
            "approval_status": user.get("approval_status"),
            "is_minor": user.get("is_minor", False),

            "kyc": {
                "aadhaar": self._mask_aadhaar(user.get("aadhaar")),
                "pan": self._mask_pan(user.get("pan")),
                "dob": user.get("dob").isoformat() if user.get("dob") else None,
                "gender": user.get("gender"),
                "occupation": user.get("occupation"),
                "address": user.get("address")
            } if user.get("kyc_status") == KYCStatus.COMPLETED else None
        }

    # =====================================================
    # MASKING HELPERS
    # =====================================================
    def _mask_aadhaar(self, aadhaar: str | None):
        if not aadhaar:
            return None
        return "XXXX-XXXX-" + aadhaar[-4:]

    def _mask_pan(self, pan: str | None):
        if not pan:
            return None
        return pan[:2] + "XXXXX" + pan[-1]
