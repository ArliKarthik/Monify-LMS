from fastapi import FastAPI
from app.routers.auth_admin import router as auth_admin_router
from app.routers.admin import router as admin_router



app = FastAPI(
    title="Loan Management System",
    description="""
## 🔐 Authentication & Authorization

This application uses **JWT-based authentication** with **Role-Based Access Control (RBAC)**.

### Login Endpoints
Use the appropriate login endpoint based on your role:

- **Admin Login** → `/auth/admin/login`
- **Manager Login** → `/auth/manager/login`
- **User Login** → `/auth/user/login`

Each login endpoint returns a **JWT access token** containing the user role.

### How to use Swagger
1. Call a login endpoint
2. Copy the `access_token`
3. Click **Authorize 🔐**
4. Paste: `Bearer <access_token>`
5. Call protected APIs

### Role Enforcement
Access to APIs is enforced using the **role claim inside the JWT**, not by the login endpoint.
""",
    version="1.0.0"
)

@app.get("/")
async def root():
    return {"message": "Welcome to the Loan Management System API"} 

# =========================
# AUTH ROUTERS
# =========================
app.include_router(auth_admin_router)


# =========================
# BUSINESS ROUTERS
# =========================
app.include_router(admin_router)
