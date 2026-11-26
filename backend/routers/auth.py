from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from schemas.auth import (
    LoginRequest,
    OAuthRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from services import auth_service

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.register_user(db, payload)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.login_user(db, payload)


@router.post("/oauth", response_model=TokenResponse)
def oauth_login(payload: OAuthRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.authenticate_oauth(db, payload)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(auth_service.get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)
