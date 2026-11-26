from __future__ import annotations

import json
from bisect import bisect_right
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import joblib
import pandas as pd

from config import settings
from schemas.prediction import (
    DatasetBenchmark,
    ImpactDriver,
    PredictionRequest,
    RecommendationItem,
    RecommendationsPayload,
)

# Exact 13-feature order matching forecast-sleep-efficiency-using-random-forest.ipynb
FEATURE_COLUMNS: List[str] = [
    "Age",
    "Sleep duration",
    "REM sleep percentage",
    "Deep sleep percentage",
    "Light sleep percentage",
    "Awakenings",
    "Caffeine consumption",
    "Alcohol consumption",
    "Exercise frequency",
    "sex",
    "smoking",
    "Bedhour",
    "Wakehour",
]

DEFAULT_BENCHMARK_MIN = 50
DEFAULT_BENCHMARK_AVG = 79
DEFAULT_BENCHMARK_MAX = 99


class SleepEfficiencyPredictor:
    """Loads the exported RandomForestRegressor and MinMaxScaler and runs explainable inference."""

    def __init__(self, artifacts_dir: Optional[Path] = None) -> None:
        self.artifacts_dir: Path = artifacts_dir or settings.ML_ARTIFACTS_DIR
        self.model: Any = None
        self.scaler: Any = None
        self.metadata: Dict[str, Any] = {}
        self.feature_importances: Dict[str, float] = {}
        self.efficiency_distribution: List[float] = []

    @property
    def is_loaded(self) -> bool:
        return self.model is not None and self.scaler is not None

    def load(self) -> None:
        model_path = self.artifacts_dir / "rf_model.joblib"
        scaler_path = self.artifacts_dir / "scaler.joblib"
        metadata_path = self.artifacts_dir / "model_metadata.json"

        if not model_path.exists() or not scaler_path.exists():
            raise FileNotFoundError(
                f"ML artifacts not found in {self.artifacts_dir}. Run train_and_export.py first."
            )

        self.model = joblib.load(model_path)
        self.scaler = joblib.load(scaler_path)

        if metadata_path.exists():
            self.metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
        else:
            self.metadata = {}

        if hasattr(self.model, "feature_importances_"):
            self.feature_importances = {
                col: float(imp)
                for col, imp in zip(FEATURE_COLUMNS, self.model.feature_importances_)
            }
        else:
            self.feature_importances = self.metadata.get("feature_importances", {})

        self.efficiency_distribution = sorted(
            float(v)
            for v in self.metadata.get("dataset_stats", {}).get("efficiency_distribution", [])
        )

    def ensure_loaded(self) -> None:
        if not self.is_loaded:
            self.load()

    def build_feature_frame(self, payload: PredictionRequest) -> pd.DataFrame:
        sex_encoded = 1 if payload.gender == "Male" else 0
        smoking_encoded = 1 if payload.smoking_status == "Smoker" else 0

        # Strict 13-feature ordering matching MinMaxScaler and RandomForestRegressor training
        row = {
            "Age": int(payload.age),
            "Sleep duration": float(payload.sleep_duration),
            "REM sleep percentage": float(payload.rem_sleep_pct),
            "Deep sleep percentage": float(payload.deep_sleep_pct),
            "Light sleep percentage": float(payload.light_sleep_pct),
            "Awakenings": float(payload.awakenings),
            "Caffeine consumption": float(payload.caffeine_intake),
            "Alcohol consumption": float(payload.alcohol_consumption),
            "Exercise frequency": float(payload.exercise_frequency),
            "sex": sex_encoded,
            "smoking": smoking_encoded,
            "Bedhour": int(payload.bedhour),
            "Wakehour": int(payload.wakehour),
        }
        return pd.DataFrame([row], columns=FEATURE_COLUMNS)

    @staticmethod
    def categorize_efficiency(efficiency_pct: int) -> str:
        if efficiency_pct >= 85:
            return "Optimal Sleep"
        if efficiency_pct >= 75:
            return "Good Sleep"
        if efficiency_pct >= 65:
            return "Fair Sleep"
        return "Poor Sleep"

    def compute_benchmark(self, raw_efficiency: float, efficiency_pct: int) -> DatasetBenchmark:
        stats = self.metadata.get("dataset_stats", {})
        metrics = self.metadata.get("metrics", {})

        dataset_min = int(stats.get("efficiency_min_pct", DEFAULT_BENCHMARK_MIN))
        dataset_avg = int(stats.get("efficiency_avg_pct", DEFAULT_BENCHMARK_AVG))
        dataset_max = int(stats.get("efficiency_max_pct", DEFAULT_BENCHMARK_MAX))
        cleaned_profiles = int(stats.get("cleaned_profiles", 370))
        model_rmse_pct = float(metrics.get("rmse_pct", 4.2))

        if self.efficiency_distribution:
            rank = bisect_right(self.efficiency_distribution, raw_efficiency)
            percentile = int(round((rank / len(self.efficiency_distribution)) * 100))
            percentile = max(1, min(99, percentile))
        else:
            span = max(1, dataset_max - dataset_min)
            percentile = int(round(((efficiency_pct - dataset_min) / span) * 100))
            percentile = max(1, min(99, percentile))

        top_bucket = max(1, 100 - percentile)
        if percentile >= 90:
            percentile_label = "Top 10%"
        elif percentile >= 75:
            percentile_label = "Top 25%"
        elif percentile >= 50:
            percentile_label = f"Top {top_bucket}%"
        elif percentile >= 25:
            percentile_label = "Below Average"
        else:
            percentile_label = "Bottom 25%"

        return DatasetBenchmark(
            dataset_min=dataset_min,
            dataset_avg=dataset_avg,
            dataset_max=dataset_max,
            user_percentage=efficiency_pct,
            percentile=percentile,
            percentile_label=percentile_label,
            cleaned_profiles=cleaned_profiles,
            model_rmse_pct=model_rmse_pct,
        )

    def compute_impact_drivers(self, payload: PredictionRequest) -> List[ImpactDriver]:
        fi = self.feature_importances
        deep = float(payload.deep_sleep_pct)
        light = float(payload.light_sleep_pct)
        rem = float(payload.rem_sleep_pct)
        awakenings = float(payload.awakenings)
        alcohol = float(payload.alcohol_consumption)
        caffeine = float(payload.caffeine_intake)
        exercise = float(payload.exercise_frequency)
        smoking = payload.smoking_status == "Smoker"
        duration = float(payload.sleep_duration)

        drivers: List[ImpactDriver] = []

        # 1. Deep Sleep driver
        deep_imp = round(fi.get("Deep sleep percentage", 0.35), 4)
        if deep >= 55:
            deep_tag, deep_sent, deep_score = "+Strong Positive", "positive", min(96, int(65 + (deep - 50) * 1.5))
            deep_detail = f"Deep sleep at {deep:.0f}% exceeds the 53% dataset average, strongly supporting restorative efficiency."
        elif deep >= 45:
            deep_tag, deep_sent, deep_score = "+Supportive", "positive", 64
            deep_detail = f"Deep sleep at {deep:.0f}% is near the dataset baseline (53%)."
        else:
            deep_tag, deep_sent, deep_score = "Major Drag", "negative", max(20, int(deep))
            deep_detail = f"Deep sleep at {deep:.0f}% is well below the 53% dataset average, lowering predicted efficiency."
        drivers.append(
            ImpactDriver(
                key="deep_sleep",
                title=f"Deep Sleep · {deep:.0f}%",
                value_label=f"{deep:.0f}%",
                status_tag=deep_tag,
                sentiment=deep_sent,
                impact_score=deep_score,
                feature_importance=deep_imp,
                detail=deep_detail,
            )
        )

        # 2. Light Sleep driver
        light_imp = round(fi.get("Light sleep percentage", 0.35), 4)
        if light <= 22:
            light_tag, light_sent, light_score = "+Healthy Low", "positive", min(92, int(92 - light * 0.6))
            light_detail = f"Light sleep at {light:.0f}% is favorably low (dataset avg 24%), leaving more time for restorative stages."
        elif light <= 32:
            light_tag, light_sent, light_score = "Mild Drag", "warning", 54
            light_detail = f"Light sleep at {light:.0f}% is slightly elevated above the 24% average."
        else:
            light_tag, light_sent, light_score = "Major Drag", "negative", max(18, int(68 - light * 0.8))
            light_detail = f"High light sleep ({light:.0f}%) displaces deep restorative cycles and reduces efficiency."
        drivers.append(
            ImpactDriver(
                key="light_sleep",
                title=f"Light Sleep · {light:.0f}%",
                value_label=f"{light:.0f}%",
                status_tag=light_tag,
                sentiment=light_sent,
                impact_score=light_score,
                feature_importance=light_imp,
                detail=light_detail,
            )
        )

        # 3. Nighttime Awakenings driver
        awk_imp = round(fi.get("Awakenings", 0.12), 4)
        awk_str = f"{int(awakenings)}×" if awakenings.is_integer() else f"{awakenings:.1f}×"
        if awakenings == 0:
            awk_tag, awk_sent, awk_score = "+Strong Positive", "positive", 94
            awk_detail = "Uninterrupted sleep with 0 awakenings maximizes continuous sleep efficiency."
        elif awakenings <= 1:
            awk_tag, awk_sent, awk_score = "Mild Drag", "warning", 58
            awk_detail = "1 nighttime awakening causes a mild efficiency dip compared to uninterrupted sleep."
        else:
            awk_tag, awk_sent, awk_score = "Major Drag", "negative", max(18, int(52 - awakenings * 9))
            awk_detail = f"{awk_str} nighttime awakenings fragment your sleep cycle and significantly lower efficiency."
        drivers.append(
            ImpactDriver(
                key="awakenings",
                title=f"Awakenings · {awk_str}",
                value_label=awk_str,
                status_tag=awk_tag,
                sentiment=awk_sent,
                impact_score=awk_score,
                feature_importance=awk_imp,
                detail=awk_detail,
            )
        )

        # 4. Combined Lifestyle Habits driver (Alcohol, Caffeine, Exercise, Smoking)
        habits_imp = round(
            fi.get("Alcohol consumption", 0.04)
            + fi.get("Caffeine consumption", 0.02)
            + fi.get("Exercise frequency", 0.03)
            + fi.get("smoking", 0.02),
            4,
        )
        habit_points = 0
        if alcohol == 0:
            habit_points += 2
        elif alcohol >= 2:
            habit_points -= 2
        else:
            habit_points -= 1

        if exercise >= 3:
            habit_points += 2
        elif exercise == 0:
            habit_points -= 1

        if caffeine <= 50:
            habit_points += 1
        elif caffeine >= 100:
            habit_points -= 1

        if smoking:
            habit_points -= 2

        alc_str = f"{int(alcohol)}" if alcohol.is_integer() else f"{alcohol:.1f}"
        ex_str = f"{int(exercise)}×" if exercise.is_integer() else f"{exercise:.1f}×"
        habits_label = f"{alc_str} Alcohol, {ex_str} Exercise"
        if smoking:
            habits_label += ", Smoker"
        elif caffeine >= 100:
            habits_label += f", {int(caffeine)}mg Caffeine"

        if habit_points >= 3:
            hab_tag, hab_sent, hab_score = "+Supportive", "positive", 82
            hab_detail = "Low alcohol/caffeine and consistent weekly exercise actively support high sleep efficiency."
        elif habit_points >= 0:
            hab_tag, hab_sent, hab_score = "Mild Drag", "warning", 56
            hab_detail = "Some daily lifestyle habits are neutral or slightly pulling down your efficiency ceiling."
        else:
            hab_tag, hab_sent, hab_score = "Major Drag", "negative", 30
            hab_detail = "Alcohol, smoking, high caffeine, or low exercise are creating noticeable sleep disruption."

        drivers.append(
            ImpactDriver(
                key="lifestyle_habits",
                title=f"Habits · {habits_label}",
                value_label=habits_label,
                status_tag=hab_tag,
                sentiment=hab_sent,
                impact_score=hab_score,
                feature_importance=habits_imp,
                detail=hab_detail,
            )
        )

        # 5. REM & Sleep Duration driver (included as 5th contextual factor if notable)
        rem_dur_imp = round(
            fi.get("REM sleep percentage", 0.04) + fi.get("Sleep duration", 0.02),
            4,
        )
        if 7.0 <= duration <= 9.0 and 18 <= rem <= 28:
            rd_tag, rd_sent, rd_score = "+Supportive", "positive", 78
            rd_detail = f"{duration:.1f} hrs duration with {rem:.0f}% REM falls squarely in the healthy restorative zone."
        elif duration < 6.5 or rem < 15:
            rd_tag, rd_sent, rd_score = "Mild Drag", "warning", 46
            rd_detail = f"{duration:.1f} hrs duration / {rem:.0f}% REM leaves limited time for late-night REM cycles."
        else:
            rd_tag, rd_sent, rd_score = "+Supportive", "positive", 68
            rd_detail = f"Sleep duration ({duration:.1f} hrs) and REM mix ({rem:.0f}%) are within a reasonable range."

        drivers.append(
            ImpactDriver(
                key="schedule_rem",
                title=f"Schedule · {duration:.1f}h ({rem:.0f}% REM)",
                value_label=f"{duration:.1f}h · {rem:.0f}% REM",
                status_tag=rd_tag,
                sentiment=rd_sent,
                impact_score=rd_score,
                feature_importance=rem_dur_imp,
                detail=rd_detail,
            )
        )

        # Sort by model feature importance descending while keeping top 4 primary drivers prominent
        drivers.sort(key=lambda d: d.feature_importance, reverse=True)
        return drivers[:4]

    def generate_recommendations(
        self, payload: PredictionRequest, efficiency_pct: int
    ) -> RecommendationsPayload:
        tips: List[RecommendationItem] = []

        if payload.awakenings >= 1:
            tips.append(
                RecommendationItem(
                    title="Eliminate Nighttime Awakenings",
                    description=(
                        f"You logged {payload.awakenings:g} awakening(s). Keeping your room cool (18-20°C), "
                        "dark, and limiting fluids 90 minutes before bed helps reach 0 awakenings."
                    ),
                    priority="high",
                    category="sleep_continuity",
                )
            )

        if payload.alcohol_consumption > 0:
            tips.append(
                RecommendationItem(
                    title="Cut Pre-Bed Alcohol to 0 Drinks",
                    description=(
                        f"Reducing alcohol from {payload.alcohol_consumption:g} drink(s) to 0 prevents "
                        "second-half sleep fragmentation and preserves deep & REM recovery."
                    ),
                    priority="high",
                    category="habits",
                )
            )

        if payload.smoking_status == "Smoker":
            tips.append(
                RecommendationItem(
                    title="Avoid Nicotine Before Sleep",
                    description=(
                        "Nicotine is a stimulant that increases light sleep and micro-awakenings. "
                        "Avoiding smoking or vaping at least 3-4 hours before bedtime measurably improves efficiency."
                    ),
                    priority="high",
                    category="habits",
                )
            )

        if payload.caffeine_intake >= 50:
            tips.append(
                RecommendationItem(
                    title="Set an Early Caffeine Cutoff",
                    description=(
                        f"With {payload.caffeine_intake:g} mg/day of caffeine, moving your last coffee or tea "
                        "at least 8 hours before bedtime protects deep sleep depth."
                    ),
                    priority="medium" if payload.caffeine_intake < 100 else "high",
                    category="habits",
                )
            )

        if float(payload.deep_sleep_pct) < 50 or float(payload.light_sleep_pct) > 30:
            tips.append(
                RecommendationItem(
                    title="Deepen Restorative Sleep Cycles",
                    description=(
                        f"Your stage mix ({payload.deep_sleep_pct:.0f}% deep / {payload.light_sleep_pct:.0f}% light) "
                        "benefits from consistent bed/wake times and dimming screens 60 minutes before bed."
                    ),
                    priority="high" if float(payload.deep_sleep_pct) < 40 else "medium",
                    category="sleep_stages",
                )
            )

        if payload.exercise_frequency < 3:
            tips.append(
                RecommendationItem(
                    title="Build to 3+ Active Days per Week",
                    description=(
                        f"Increasing exercise from {payload.exercise_frequency:g} to 3-4 days/week (30+ mins) "
                        "boosts sleep drive and deep sleep percentage."
                    ),
                    priority="medium",
                    category="habits",
                )
            )

        if payload.sleep_duration < 7.0 or (1 <= payload.bedhour <= 4):
            tips.append(
                RecommendationItem(
                    title="Anchor an Earlier, 7.5-8h Sleep Window",
                    description=(
                        f"Going to bed around 22:00-23:00 and targeting 7.5-8.0 hours (currently {payload.sleep_duration:.1f}h) "
                        "aligns your sleep stages with your circadian rhythm."
                    ),
                    priority="medium",
                    category="schedule",
                )
            )

        if not tips:
            tips.append(
                RecommendationItem(
                    title="Maintain Your High-Efficiency Routine",
                    description=(
                        "Keep your consistent bedtime, 0 alcohol, and regular weekly activity to sustain "
                        "90%+ sleep efficiency across the week."
                    ),
                    priority="low",
                    category="maintenance",
                )
            )

        # Keep top 3 highest-leverage tips
        priority_rank = {"high": 0, "medium": 1, "low": 2}
        tips.sort(key=lambda t: priority_rank[t.priority])
        top_tips = tips[:3]

        if efficiency_pct >= 90:
            headline = "How to Maintain 90%+"
            summary = (
                "You are already in the elite 90%+ sleep efficiency tier. "
                + top_tips[0].description
            )
        else:
            headline = "How to Reach 90%+"
            if len(top_tips) >= 2:
                summary = (
                    f"Focusing on '{top_tips[0].title.lower()}' and '{top_tips[1].title.lower()}' "
                    "are your highest-leverage levers to push sleep efficiency toward 90%+."
                )
            else:
                summary = top_tips[0].description

        return RecommendationsPayload(
            headline=headline,
            summary=summary,
            tips=top_tips,
        )

    def predict(
        self, payload: PredictionRequest
    ) -> Tuple[float, int, str, DatasetBenchmark, List[ImpactDriver], RecommendationsPayload]:
        self.ensure_loaded()

        feature_df = self.build_feature_frame(payload)
        scaled_features = self.scaler.transform(feature_df)
        raw_pred = float(self.model.predict(scaled_features)[0])
        clamped_pred = max(0.0, min(1.0, raw_pred))

        predicted_efficiency = round(clamped_pred, 2)
        efficiency_percentage = int(round(clamped_pred * 100))
        sleep_category = self.categorize_efficiency(efficiency_percentage)
        benchmark = self.compute_benchmark(clamped_pred, efficiency_percentage)
        impact_drivers = self.compute_impact_drivers(payload)
        recommendations = self.generate_recommendations(payload, efficiency_percentage)

        return (
            predicted_efficiency,
            efficiency_percentage,
            sleep_category,
            benchmark,
            impact_drivers,
            recommendations,
        )


predictor = SleepEfficiencyPredictor()
