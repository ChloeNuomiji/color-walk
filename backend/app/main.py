from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import game
from app.core.config import ALLOWED_ORIGINS
from app.db import init_db

app = FastAPI(title="Color Walk API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(game.router)


@app.on_event("startup")
def on_startup():
    init_db()


@app.get("/")
def root():
    return {"message": "Color Walk backend is running"}
