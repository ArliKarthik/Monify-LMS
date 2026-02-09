from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.auth_admin import router as auth_admin_router
from app.routers.auth_manager import router as auth_manager_router
from app.routers.auth_user import router as auth_user_router

from app.routers.admin import router as admin_router
from app.routers.loan_manager import router as loan_manager_router
from app.routers.bank_manager import router as bank_manager_router
from app.routers.loan_application import router as loan_router
from app.routers.user import router as user_router


# ============================================
# APP INITIALIZATION
# ============================================

app = FastAPI(
    title="Loan Management System",
    description="""
## 🔐 Authentication & Authorization

This API uses **JWT-based authentication** with **Role-Based Access Control (RBAC)**.

### Login Endpoints
Use the correct endpoint based on your role:

- **Admin Login** → `/auth/admin/login`
- **Manager Login** → `/auth/manager/login`
- **User Login** → `/auth/user/login`

Each login returns a **JWT access token** with a `role` claim.

### Using Swagger
1. Call a login endpoint
2. Copy the `access_token`
3. Click **Authorize 🔐**
4. Paste: `Bearer <access_token>`
5. Access protected APIs

### Role Enforcement
Authorization is enforced using the **role inside JWT**, not URL patterns.
""",
    version="1.0.0",
)


# ============================================
# CORS CONFIGURATION (CRITICAL FOR FRONTEND)
# ============================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # Vite frontend
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================
# ROOT HEALTH CHECK
# ============================================

@app.get("/")
async def root():
    return {
        "status": "ok",
        "message": "Loan Management System API is running"
    }


# ============================================
# AUTH ROUTERS
# ============================================

app.include_router(auth_admin_router, prefix="/auth/admin", tags=["Auth - Admin"])
app.include_router(auth_manager_router, prefix="/auth/manager", tags=["Auth - Manager"])
app.include_router(auth_user_router, prefix="/auth/user", tags=["Auth - User"])


# ============================================
# BUSINESS ROUTERS (PROTECTED)
# ============================================

app.include_router(admin_router, prefix="/admin", tags=["Admin"])
app.include_router(loan_manager_router, prefix="/manager/loan", tags=["Loan Manager"])
app.include_router(bank_manager_router, prefix="/manager/bank", tags=["Bank Manager"])
app.include_router(loan_router, prefix="/loans", tags=["Loans"])
app.include_router(user_router, prefix="/user", tags=["User"])
