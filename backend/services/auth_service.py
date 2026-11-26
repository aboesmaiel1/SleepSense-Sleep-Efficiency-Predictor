from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Dict, Optional, Tuple

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from models.user import User
from schemas.auth import LoginRequest, OAuthRequest, RegisterRequest, TokenResponse, UserResponse

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(plain_password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(user: User, remember_me: bool = False) -> Tuple[str, int]:
    now = datetime.now(timezone.utc)
    if remember_me:
        delta = timedelta(days=settings.JWT_REMEMBER_EXPIRE_DAYS)
    else:
        delta = timedelta(hours=settings.JWT_EXPIRE_HOURS)

    expires_at = now + delta
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "provider": user.auth_provider,
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return token, int(delta.total_seconds())


def decode_access_token(token: str) -> Dict[str, object]:
    try:
        return jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Access token has expired.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )


def _build_token_response(user: User, remember_me: bool = False) -> TokenResponse:
    token, expires_in = create_access_token(user, remember_me=remember_me)
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=expires_in,
        user=UserResponse.model_validate(user),
    )


def register_user(db: Session, payload: RegisterRequest) -> TokenResponse:
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        first_name=payload.first_name,
        last_name=payload.last_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        auth_provider="local",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return _build_token_response(user, remember_me=False)


def login_user(db: Session, payload: LoginRequest) -> TokenResponse:
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not user.hashed_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    return _build_token_response(user, remember_me=payload.remember_me)


def verify_oauth_payload(payload: OAuthRequest) -> Dict[str, str]:
    """Extract verified identity claims from Google/Apple OAuth tokens.

    In production with GOOGLE_OAUTH_CLIENT_ID / APPLE_OAUTH_CLIENT_ID configured,
    swap the unverified JWT inspection below for signature verification against
    Google/Apple JWKS keys.
    """
    claims: Dict[str, object] = {}
    if payload.id_token:
        try:
            claims = jwt.decode(
                payload.id_token,
                options={"verify_signature": False, "verify_exp": False},
            )
        except jwt.InvalidTokenError:
            claims = {}

    email = str(claims.get("email") or payload.email or "").strip().lower()
    if not email or "@" not in email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OAuth token did not provide a valid email address.",
        )

    given_name = str(
        claims.get("given_name")
        or payload.first_name
        or email.split("@")[0].split(".")[0].capitalize()
    ).strip()
    family_name = str(
        claims.get("family_name")
        or payload.last_name
        or "User"
    ).strip()

    return {
        "email": email,
        "first_name": given_name[:100] or "SleepSense",
        "last_name": family_name[:100] or "User",
    }


def authenticate_oauth(db: Session, payload: OAuthRequest) -> TokenResponse:
    identity = verify_oauth_payload(payload)
    user = db.query(User).filter(User.email == identity["email"]).first()

    if not user:
        user = User(
            first_name=identity["first_name"],
            last_name=identity["last_name"],
            email=identity["email"],
            hashed_password=None,
            auth_provider=payload.provider,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return _build_token_response(user, remember_me=payload.remember_me)


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(credentials.credentials)
    sub = payload.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token subject.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(User.id == int(str(sub))).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User no longer exists.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def get_optional_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Optional[User]:
    if credentials is None:
        return None
    return get_current_user(credentials=credentials, db=db)
