from __future__ import annotations

import re
from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator

TIME_HHMM_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")

TYPICAL_DEEP_SLEEP_PCT = 53.0
TYPICAL_REM_SLEEP_PCT = 23.0
TYPICAL_LIGHT_SLEEP_PCT = 24.0


class PredictionRequest(BaseModel):
    age: int = Field(..., ge=9, le=69, description="User age in years (9-69)")
    gender: Literal["Female", "Male"]
    bedtime: str = Field(..., description="Bedtime in 24-hour HH:MM format, e.g. 23:00")
    wakeup_time: str = Field(..., description="Wake-up time in 24-hour HH:MM format, e.g. 06:30")
    sleep_duration: float = Field(..., ge=5.0, le=10.0, description="Total sleep duration in hours (5.0-10.0)")
    awakenings: float = Field(..., ge=0.0, le=4.0, description="Nighttime awakenings count (0-4)")
    use_typical_stages: bool = Field(
        default=False,
        description="If true (or if all stage fields are omitted), fills dataset averages: Deep 53%, REM 23%, Light 24%",
    )
    deep_sleep_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    rem_sleep_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    light_sleep_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    caffeine_intake: float = Field(..., ge=0.0, le=200.0, description="Daily caffeine intake in mg (0-200)")
    alcohol_consumption: float = Field(..., ge=0.0, le=5.0, description="Alcoholic drinks before bed (0-5)")
    exercise_frequency: float = Field(..., ge=0.0, le=5.0, description="Exercise days per week (0-5)")
    smoking_status: Literal["Non-Smoker", "Smoker"]

    @field_validator("bedtime", "wakeup_time")
    @classmethod
    def validate_hhmm(cls, v: str) -> str:
        cleaned = v.strip()
        if not TIME_HHMM_RE.match(cleaned):
            raise ValueError("Time must be in valid 24-hour HH:MM format (00:00 to 23:59).")
        return cleaned

    @model_validator(mode="after")
    def validate_sleep_stages(self) -> "PredictionRequest":
        all_missing = (
            self.deep_sleep_pct is None
            and self.rem_sleep_pct is None
            and self.light_sleep_pct is None
        )
        if self.use_typical_stages or all_missing:
            self.deep_sleep_pct = TYPICAL_DEEP_SLEEP_PCT
            self.rem_sleep_pct = TYPICAL_REM_SLEEP_PCT
            self.light_sleep_pct = TYPICAL_LIGHT_SLEEP_PCT
            return self

        if (
            self.deep_sleep_pct is None
            or self.rem_sleep_pct is None
            or self.light_sleep_pct is None
        ):
            raise ValueError(
                "Provide all three sleep stage percentages (deep, rem, light) or set use_typical_stages=true."
            )

        total = self.deep_sleep_pct + self.rem_sleep_pct + self.light_sleep_pct
        if abs(total - 100.0) > 0.01:
            raise ValueError(
                f"Sleep stage percentages (deep + rem + light) must sum to 100 (got {round(total, 2)})."
            )
        return self

    @property
    def bedhour(self) -> int:
        return int(self.bedtime.split(":")[0])

    @property
    def wakehour(self) -> int:
        return int(self.wakeup_time.split(":")[0])


class PredictionInputs(BaseModel):
    age: int
    gender: str
    bedtime: str
    wakeup_time: str
    bedhour: int
    wakehour: int
    sleep_duration: float
    awakenings: float
    deep_sleep_pct: float
    rem_sleep_pct: float
    light_sleep_pct: float
    caffeine_intake: float
    alcohol_consumption: float
    exercise_frequency: float
    smoking_status: str


class DatasetBenchmark(BaseModel):
    dataset_min: int
    dataset_avg: int
    dataset_max: int
    user_percentage: int
    percentile: int
    percentile_label: str
    cleaned_profiles: int
    model_rmse_pct: float


class ImpactDriver(BaseModel):
    key: str
    title: str
    value_label: str
    status_tag: str
    sentiment: Literal["positive", "warning", "negative"]
    impact_score: int = Field(..., ge=0, le=100)
    feature_importance: float
    detail: str


class RecommendationItem(BaseModel):
    title: str
    description: str
    priority: Literal["high", "medium", "low"]
    category: str


class RecommendationsPayload(BaseModel):
    headline: str
    summary: str
    tips: List[RecommendationItem]


class PredictionResponse(BaseModel):
    id: Optional[int] = None
    user_id: Optional[int] = None
    saved: bool
    inputs: PredictionInputs
    predicted_efficiency: float
    efficiency_percentage: int
    sleep_category: str
    benchmark: DatasetBenchmark
    impact_drivers: List[ImpactDriver]
    recommendations: RecommendationsPayload
    created_at: datetime


class HistorySummary(BaseModel):
    total_predictions: int
    average_efficiency: Optional[float] = None
    best_efficiency: Optional[int] = None
    latest_efficiency: Optional[int] = None
    improvement_trend: Optional[float] = None
    trend_direction: Literal["improving", "declining", "stable", "insufficient_data"]


class PredictionHistoryResponse(BaseModel):
    summary: HistorySummary
    predictions: List[PredictionResponse]


class DeleteResponse(BaseModel):
    deleted: bool
    id: int
    message: str
