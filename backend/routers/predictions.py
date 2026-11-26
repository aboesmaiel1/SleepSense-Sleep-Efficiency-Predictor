from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from schemas.prediction import (
    DeleteResponse,
    PredictionHistoryResponse,
    PredictionRequest,
    PredictionResponse,
)
from services import auth_service, prediction_service

router = APIRouter(prefix="/api/predictions", tags=["Predictions"])


@router.post("/predict", response_model=PredictionResponse, status_code=status.HTTP_200_OK)
def predict_sleep_efficiency(
    payload: PredictionRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(auth_service.get_optional_current_user),
) -> PredictionResponse:
    return prediction_service.create_prediction(db=db, payload=payload, current_user=current_user)


@router.get("/history", response_model=PredictionHistoryResponse)
def get_prediction_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(auth_service.get_current_user),
) -> PredictionHistoryResponse:
    return prediction_service.get_user_history(db=db, current_user=current_user)


@router.get("/{prediction_id}", response_model=PredictionResponse)
def get_prediction(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(auth_service.get_current_user),
) -> PredictionResponse:
    return prediction_service.get_prediction_by_id(
        db=db, prediction_id=prediction_id, current_user=current_user
    )


@router.delete("/{prediction_id}", response_model=DeleteResponse)
def delete_prediction(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(auth_service.get_current_user),
) -> DeleteResponse:
    return prediction_service.delete_prediction_by_id(
        db=db, prediction_id=prediction_id, current_user=current_user
    )
