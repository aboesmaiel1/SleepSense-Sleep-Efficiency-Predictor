from __future__ import annotations

from datetime import datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

if TYPE_CHECKING:
    from models.user import User


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Prediction(Base):
    __tablename__ = "predictions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )

    # All raw & processed input features
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    gender: Mapped[str] = mapped_column(String(16), nullable=False)
    bedtime: Mapped[str] = mapped_column(String(5), nullable=False)
    wakeup_time: Mapped[str] = mapped_column(String(5), nullable=False)
    bedhour: Mapped[int] = mapped_column(Integer, nullable=False)
    wakehour: Mapped[int] = mapped_column(Integer, nullable=False)
    sleep_duration: Mapped[float] = mapped_column(Float, nullable=False)
    awakenings: Mapped[float] = mapped_column(Float, nullable=False)
    deep_sleep_pct: Mapped[float] = mapped_column(Float, nullable=False)
    rem_sleep_pct: Mapped[float] = mapped_column(Float, nullable=False)
    light_sleep_pct: Mapped[float] = mapped_column(Float, nullable=False)
    caffeine_intake: Mapped[float] = mapped_column(Float, nullable=False)
    alcohol_consumption: Mapped[float] = mapped_column(Float, nullable=False)
    exercise_frequency: Mapped[float] = mapped_column(Float, nullable=False)
    smoking_status: Mapped[str] = mapped_column(String(16), nullable=False)

    # Prediction output & explainability payloads
    predicted_efficiency: Mapped[float] = mapped_column(Float, nullable=False)
    efficiency_percentage: Mapped[int] = mapped_column(Integer, nullable=False)
    sleep_category: Mapped[str] = mapped_column(String(32), nullable=False)
    impact_drivers: Mapped[str] = mapped_column(Text, nullable=False)
    recommendations: Mapped[str] = mapped_column(Text, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow
    )

    user: Mapped[Optional["User"]] = relationship("User", back_populates="predictions")
