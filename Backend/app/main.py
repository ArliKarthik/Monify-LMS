from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# =========================
# AUTH ROUTERS
# =========================
from app.routers.auth_admin import router as auth_admin_router
from app.routers.auth_manager import router as auth_manager_router
from app.routers.auth_user import router as auth_user_router

# =========================
# BUSINESS ROUTERS
# =========================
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
- Admin → `/auth/admin/login`
- Manager → `/auth/manager/login`
- User → `/auth/user/login`

### Using Swagger
1. Login
2. Copy `access_token`
3. Click **Authorize 🔐**
4. Paste `Bearer <token>`
""",
    version="1.0.0",
)

# ============================================
# CORS CONFIGURATION
# ============================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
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
# AUTH ROUTES
# ============================================

app.include_router(auth_admin_router, prefix="/auth/admin", tags=["Auth - Admin"])
app.include_router(auth_manager_router, prefix="/auth/manager", tags=["Auth - Manager"])
app.include_router(auth_user_router, prefix="/auth/user")

# ============================================
# PROTECTED BUSINESS ROUTES
# ============================================

app.include_router(admin_router)
app.include_router(loan_manager_router)
app.include_router(bank_manager_router)

# 🔥 USER LOAN ROUTES (IMPORTANT)
app.include_router(loan_router, prefix="/loans")

# USER PROFILE / DASHBOARD ROUTES
app.include_router(user_router, prefix="/users", tags=["Users"])
