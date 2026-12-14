from __future__ import annotations

import os
from pathlib import Path
from typing import List

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(BACKEND_DIR / ".env")


class Settings:
    APP_NAME: str = "SleepSense API"
    APP_VERSION: str = "1.0.0"

    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{(BACKEND_DIR / 'sleepsense.db').as_posix()}",
    )

    JWT_SECRET_KEY: str = os.getenv(
        "JWT_SECRET_KEY",
        "sleepsense-dev-secret-change-in-production-9f8e7d6c5b4a3210",
    )
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRE_HOURS: int = int(os.getenv("JWT_EXPIRE_HOURS", "24"))
    JWT_REMEMBER_EXPIRE_DAYS: int = int(os.getenv("JWT_REMEMBER_EXPIRE_DAYS", "30"))

    CORS_ORIGINS: List[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000",
        ).split(",")
        if origin.strip()
    ]

    ML_ARTIFACTS_DIR: Path = Path(
        os.getenv("ML_ARTIFACTS_DIR", str(BACKEND_DIR / "ml" / "artifacts"))
    )

    FRONTEND_DIST_DIR: str = os.getenv("FRONTEND_DIST_DIR", "").strip()

    GOOGLE_OAUTH_CLIENT_ID: str = os.getenv("GOOGLE_OAUTH_CLIENT_ID", "")
    APPLE_OAUTH_CLIENT_ID: str = os.getenv("APPLE_OAUTH_CLIENT_ID", "")


settings = Settings()
