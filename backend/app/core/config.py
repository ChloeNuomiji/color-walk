import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = Path(os.getenv("COLOR_WALK_DATA_DIR", BASE_DIR / "data"))
STORAGE_DIR = Path(os.getenv("COLOR_WALK_STORAGE_DIR", BASE_DIR / "storage"))
UPLOADS_DIR = STORAGE_DIR / "uploads"
DATABASE_PATH = Path(os.getenv("COLOR_WALK_DATABASE_PATH", DATA_DIR / "color_walk.db"))
MAX_UPLOAD_SIZE = int(os.getenv("COLOR_WALK_MAX_UPLOAD_SIZE", 10 * 1024 * 1024))
DEFAULT_SESSION_ID = os.getenv("COLOR_WALK_DEFAULT_SESSION_ID", "default")
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "COLOR_WALK_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
