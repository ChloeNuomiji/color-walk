from pathlib import Path

from fastapi import APIRouter, File, Query, UploadFile
from fastapi.responses import FileResponse

from app.core.config import DEFAULT_SESSION_ID
from app.schemas.photo import PhotoResponse
from app.services.photo_service import get_photo_or_404, list_photos, save_photo

router = APIRouter(prefix="/api/game", tags=["game"])


@router.get("/daily-color")
def get_daily_color():
    return {
        "colorName": "Sky Blue",
        "colorHex": "#87CEEB",
        "targetCount": 5,
        "message": "Take a walk and find this color in your world 🌈",
    }


@router.get("/photos", response_model=list[PhotoResponse])
def get_photos(session_id: str = Query(default=DEFAULT_SESSION_ID)):
    return list_photos(session_id)


@router.post("/photos", response_model=PhotoResponse)
async def upload_photo(
    slot_index: int = Query(..., ge=0, le=4),
    session_id: str = Query(default=DEFAULT_SESSION_ID),
    file: UploadFile = File(...),
):
    return await save_photo(session_id, slot_index, file)


@router.get("/photos/{photo_id}/file")
def get_photo_file(photo_id: str):
    photo = get_photo_or_404(photo_id)
    file_path = Path(photo["storage_path"])

    return FileResponse(
        path=file_path,
        media_type=photo["mime_type"],
        filename=photo["original_filename"],
    )
