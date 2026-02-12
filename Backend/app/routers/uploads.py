from __future__ import annotations

from datetime import datetime
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status, Request
from fastapi.responses import FileResponse

from app.auth.dependencies import get_current_user, AuthContext
from app.enums.role import Role


router = APIRouter(prefix="/uploads", tags=["Uploads"])


def _upload_root() -> Path:
    # Stored outside app package to avoid accidental packaging as code.
    return Path(__file__).resolve().parents[2] / "uploads"


@router.post("/income-slip", status_code=status.HTTP_201_CREATED)
async def upload_income_slip(
    request: Request,
    file: UploadFile = File(...),
    auth: AuthContext = Depends(get_current_user),
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing file")

    # Basic validation for PDF
    if file.content_type not in ("application/pdf", "application/x-pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Max file size is 5MB")

    # Create folder per user id
    root = _upload_root()
    user_dir = root / "income_slips" / str(auth.user_id)
    user_dir.mkdir(parents=True, exist_ok=True)

    stamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
    filename = f"{stamp}_{uuid4().hex}.pdf"
    path = user_dir / filename
    path.write_bytes(content)

    public_path = f"/uploads/files/income-slips/{auth.user_id}/{filename}"
    base = str(request.base_url).rstrip("/")
    return {
        "file_name": filename,
        "url": f"{base}{public_path}",
    }


@router.get("/files/income-slips/{user_id}/{file_name}")
async def get_income_slip(
    user_id: str,
    file_name: str,
    auth: AuthContext = Depends(get_current_user),
):
    if auth.role != Role.USER:
        raise HTTPException(status_code=403, detail="Access denied")

    # Users can only access their own uploaded documents.
    if str(auth.user_id) != str(user_id):
        raise HTTPException(status_code=403, detail="Access denied")

    root = _upload_root()
    path = root / "income_slips" / str(user_id) / file_name
    if not path.exists() or not path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(
        path=str(path),
        media_type="application/pdf",
        filename=file_name,
    )
