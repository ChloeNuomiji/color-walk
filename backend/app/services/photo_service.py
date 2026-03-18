from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

from app.core.config import MAX_UPLOAD_SIZE, UPLOADS_DIR
from app.db import get_db


def ensure_upload_dir(session_id: str) -> Path:
    upload_dir = UPLOADS_DIR / session_id
    upload_dir.mkdir(parents=True, exist_ok=True)
    return upload_dir


def validate_upload(file: UploadFile, content: bytes) -> None:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only image uploads are supported.",
        )

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if len(content) > MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image is too large. Please keep uploads under 10 MB.",
        )


def serialize_photo(row) -> dict:
    return {
        "id": row["id"],
        "sessionId": row["session_id"],
        "slotIndex": row["slot_index"],
        "originalFilename": row["original_filename"],
        "mimeType": row["mime_type"],
        "fileSize": row["file_size"],
        "imageUrl": f"/api/game/photos/{row['id']}/file",
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def list_photos(session_id: str) -> list[dict]:
    with get_db() as connection:
        rows = connection.execute(
            """
            SELECT *
            FROM photos
            WHERE session_id = ?
            ORDER BY slot_index ASC
            """,
            (session_id,),
        ).fetchall()

    return [serialize_photo(row) for row in rows]


def get_photo_or_404(photo_id: str):
    with get_db() as connection:
        row = connection.execute(
            """
            SELECT *
            FROM photos
            WHERE id = ?
            """,
            (photo_id,),
        ).fetchone()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo not found.",
        )

    return row


async def save_photo(session_id: str, slot_index: int, file: UploadFile) -> dict:
    content = await file.read()
    validate_upload(file, content)

    now = datetime.now(UTC).isoformat()

    with get_db() as connection:
        existing = connection.execute(
            """
            SELECT *
            FROM photos
            WHERE session_id = ? AND slot_index = ?
            """,
            (session_id, slot_index),
        ).fetchone()

        photo_id = existing["id"] if existing else str(uuid4())
        upload_dir = ensure_upload_dir(session_id)
        file_extension = Path(file.filename or "").suffix or ".jpg"
        storage_path = upload_dir / f"{photo_id}{file_extension.lower()}"

        if existing:
            old_path = Path(existing["storage_path"])
            if old_path.exists() and old_path != storage_path:
                old_path.unlink()

        storage_path.write_bytes(content)

        if existing:
            connection.execute(
                """
                UPDATE photos
                SET original_filename = ?,
                    storage_path = ?,
                    mime_type = ?,
                    file_size = ?,
                    updated_at = ?
                WHERE id = ?
                """,
                (
                    file.filename or storage_path.name,
                    str(storage_path),
                    file.content_type,
                    len(content),
                    now,
                    photo_id,
                ),
            )
        else:
            connection.execute(
                """
                INSERT INTO photos (
                    id,
                    session_id,
                    slot_index,
                    original_filename,
                    storage_path,
                    mime_type,
                    file_size,
                    created_at,
                    updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    photo_id,
                    session_id,
                    slot_index,
                    file.filename or storage_path.name,
                    str(storage_path),
                    file.content_type,
                    len(content),
                    now,
                    now,
                ),
            )

        row = connection.execute(
            """
            SELECT *
            FROM photos
            WHERE id = ?
            """,
            (photo_id,),
        ).fetchone()

    return serialize_photo(row)
