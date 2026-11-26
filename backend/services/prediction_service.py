from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ml.predictor import predictor
from models.prediction import Prediction
from models.user import User
from schemas.prediction import (
    DeleteResponse,
    HistorySummary,
    ImpactDriver,
    PredictionHistoryResponse,
    PredictionInputs,
    PredictionRequest,
    PredictionResponse,
    RecommendationsPayload,
)


def _record_to_response(record: Prediction) -> PredictionResponse:
    inputs = PredictionInputs(
        age=record.age,
        gender=record.gender,
        bedtime=record.bedtime,
        wakeup_time=record.wakeup_time,
        bedhour=record.bedhour,
        wakehour=record.wakehour,
        sleep_duration=record.sleep_duration,
        awakenings=record.awakenings,
        deep_sleep_pct=record.deep_sleep_pct,
        rem_sleep_pct=record.rem_sleep_pct,
        light_sleep_pct=record.light_sleep_pct,
        caffeine_intake=record.caffeine_intake,
        alcohol_consumption=record.alcohol_consumption,
        exercise_frequency=record.exercise_frequency,
        smoking_status=record.smoking_status,
    )

    drivers_raw = json.loads(record.impact_drivers)
    recs_raw = json.loads(record.recommendations)

    benchmark = predictor.compute_benchmark(
        record.predicted_efficiency, record.efficiency_percentage
    )

    return PredictionResponse(
        id=record.id,
        user_id=record.user_id,
        saved=True,
        inputs=inputs,
        predicted_efficiency=record.predicted_efficiency,
        efficiency_percentage=record.efficiency_percentage,
        sleep_category=record.sleep_category,
        benchmark=benchmark,
        impact_drivers=[ImpactDriver.model_validate(d) for d in drivers_raw],
        recommendations=RecommendationsPayload.model_validate(recs_raw),
        created_at=record.created_at,
    )


def create_prediction(
    db: Session,
    payload: PredictionRequest,
    current_user: Optional[User] = None,
) -> PredictionResponse:
    (
        predicted_efficiency,
        efficiency_percentage,
        sleep_category,
        benchmark,
        impact_drivers,
        recommendations,
    ) = predictor.predict(payload)

    inputs = PredictionInputs(
        age=payload.age,
        gender=payload.gender,
        bedtime=payload.bedtime,
        wakeup_time=payload.wakeup_time,
        bedhour=payload.bedhour,
        wakehour=payload.wakehour,
        sleep_duration=payload.sleep_duration,
        awakenings=payload.awakenings,
        deep_sleep_pct=float(payload.deep_sleep_pct),
        rem_sleep_pct=float(payload.rem_sleep_pct),
        light_sleep_pct=float(payload.light_sleep_pct),
        caffeine_intake=payload.caffeine_intake,
        alcohol_consumption=payload.alcohol_consumption,
        exercise_frequency=payload.exercise_frequency,
        smoking_status=payload.smoking_status,
    )

    if current_user is not None:
        record = Prediction(
            user_id=current_user.id,
            age=inputs.age,
            gender=inputs.gender,
            bedtime=inputs.bedtime,
            wakeup_time=inputs.wakeup_time,
            bedhour=inputs.bedhour,
            wakehour=inputs.wakehour,
            sleep_duration=inputs.sleep_duration,
            awakenings=inputs.awakenings,
            deep_sleep_pct=inputs.deep_sleep_pct,
            rem_sleep_pct=inputs.rem_sleep_pct,
            light_sleep_pct=inputs.light_sleep_pct,
            caffeine_intake=inputs.caffeine_intake,
            alcohol_consumption=inputs.alcohol_consumption,
            exercise_frequency=inputs.exercise_frequency,
            smoking_status=inputs.smoking_status,
            predicted_efficiency=predicted_efficiency,
            efficiency_percentage=efficiency_percentage,
            sleep_category=sleep_category,
            impact_drivers=json.dumps([d.model_dump() for d in impact_drivers]),
            recommendations=json.dumps(recommendations.model_dump()),
        )
        db.add(record)
        db.commit()
        db.refresh(record)

        return PredictionResponse(
            id=record.id,
            user_id=record.user_id,
            saved=True,
            inputs=inputs,
            predicted_efficiency=predicted_efficiency,
            efficiency_percentage=efficiency_percentage,
            sleep_category=sleep_category,
            benchmark=benchmark,
            impact_drivers=impact_drivers,
            recommendations=recommendations,
            created_at=record.created_at,
        )

    return PredictionResponse(
        id=None,
        user_id=None,
        saved=False,
        inputs=inputs,
        predicted_efficiency=predicted_efficiency,
        efficiency_percentage=efficiency_percentage,
        sleep_category=sleep_category,
        benchmark=benchmark,
        impact_drivers=impact_drivers,
        recommendations=recommendations,
        created_at=datetime.now(timezone.utc),
    )


def get_user_history(db: Session, current_user: User) -> PredictionHistoryResponse:
    records: List[Prediction] = (
        db.query(Prediction)
        .filter(Prediction.user_id == current_user.id)
        .order_by(Prediction.created_at.desc(), Prediction.id.desc())
        .all()
    )

    total = len(records)
    if total == 0:
        summary = HistorySummary(
            total_predictions=0,
            average_efficiency=None,
            best_efficiency=None,
            latest_efficiency=None,
            improvement_trend=None,
            trend_direction="insufficient_data",
        )
        return PredictionHistoryResponse(summary=summary, predictions=[])

    scores = [r.efficiency_percentage for r in records]
    avg_eff = round(sum(scores) / total, 1)
    best_eff = max(scores)
    latest_eff = scores[0]

    if total == 1:
        trend_value: Optional[float] = None
        trend_direction = "insufficient_data"
    else:
        # Compare newest prediction against oldest (or average of older entries)
        baseline_scores = scores[1:]
        baseline_avg = sum(baseline_scores) / len(baseline_scores)
        trend_value = round(latest_eff - baseline_avg, 1)
        if trend_value > 1.0:
            trend_direction = "improving"
        elif trend_value < -1.0:
            trend_direction = "declining"
        else:
            trend_direction = "stable"

    summary = HistorySummary(
        total_predictions=total,
        average_efficiency=avg_eff,
        best_efficiency=best_eff,
        latest_efficiency=latest_eff,
        improvement_trend=trend_value,
        trend_direction=trend_direction,
    )

    return PredictionHistoryResponse(
        summary=summary,
        predictions=[_record_to_response(r) for r in records],
    )


def get_prediction_by_id(
    db: Session, prediction_id: int, current_user: User
) -> PredictionResponse:
    record = (
        db.query(Prediction)
        .filter(Prediction.id == prediction_id, Prediction.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prediction {prediction_id} not found.",
        )
    return _record_to_response(record)


def delete_prediction_by_id(
    db: Session, prediction_id: int, current_user: User
) -> DeleteResponse:
    record = (
        db.query(Prediction)
        .filter(Prediction.id == prediction_id, Prediction.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prediction {prediction_id} not found.",
        )
    db.delete(record)
    db.commit()
    return DeleteResponse(
        deleted=True,
        id=prediction_id,
        message=f"Prediction {prediction_id} deleted successfully.",
    )
