from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import List

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import MinMaxScaler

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

TARGET_COLUMN = "Sleep efficiency"


def load_and_preprocess(csv_path: Path) -> pd.DataFrame:
    df = pd.read_csv(csv_path)

    # 1. Binary encoding for Gender and Smoking status (exact notebook logic)
    df["sex"] = df["Gender"].apply(lambda x: 1 if x == "Male" else 0)
    df["smoking"] = df["Smoking status"].apply(lambda x: 1 if x == "Yes" else 0)

    # 2. Extract Bedhour and Wakehour from datetime strings
    df["Bedtime"] = pd.to_datetime(df["Bedtime"], format="%Y-%m-%d %H:%M:%S")
    df["Wakeup time"] = pd.to_datetime(df["Wakeup time"], format="%Y-%m-%d %H:%M:%S")
    df["Bedhour"] = df["Bedtime"].dt.hour
    df["Wakehour"] = df["Wakeup time"].dt.hour

    # 3. Drop raw/unused columns and missing values
    df.drop(["ID", "Gender", "Bedtime", "Wakeup time", "Smoking status"], axis="columns", inplace=True)
    df.dropna(inplace=True)

    # 4. IQR outlier filtering (exact 0.2 / 0.8 quantiles from notebook)
    q1 = df.quantile(0.2)
    q3 = df.quantile(0.8)
    iqr = q3 - q1
    df_cleaned = df[~((df < (q1 - 1.5 * iqr)) | (df > (q3 + 1.5 * iqr))).any(axis=1)].copy()

    # Enforce strict column ordering (13 features + target)
    expected_cols = FEATURE_COLUMNS + [TARGET_COLUMN]
    missing = [c for c in expected_cols if c not in df_cleaned.columns]
    if missing:
        raise ValueError(f"Missing expected columns after preprocessing: {missing}")

    return df_cleaned[expected_cols]


def train_and_export(csv_path: Path, artifacts_dir: Path) -> dict:
    artifacts_dir.mkdir(parents=True, exist_ok=True)

    df_cleaned = load_and_preprocess(csv_path)

    X = df_cleaned[FEATURE_COLUMNS]
    y = df_cleaned[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=3897
    )

    scaler = MinMaxScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    rf_model = RandomForestRegressor(
        max_depth=10,
        n_estimators=200,
        random_state=42,
    )
    rf_model.fit(X_train_scaled, y_train.values.ravel())

    y_pred = rf_model.predict(X_test_scaled)
    mse = float(mean_squared_error(y_test, y_pred))
    rmse = float(np.sqrt(mse))
    mae = float(mean_absolute_error(y_test, y_pred))
    r2 = float(r2_score(y_test, y_pred))

    model_path = artifacts_dir / "rf_model.joblib"
    scaler_path = artifacts_dir / "scaler.joblib"
    metadata_path = artifacts_dir / "model_metadata.json"

    joblib.dump(rf_model, model_path)
    joblib.dump(scaler, scaler_path)

    efficiency_values = sorted(float(v) for v in y.values.tolist())
    feature_importances = {
        col: round(float(imp), 6)
        for col, imp in zip(FEATURE_COLUMNS, rf_model.feature_importances_)
    }
    feature_means = {
        col: round(float(X[col].mean()), 3) for col in FEATURE_COLUMNS
    }

    metadata = {
        "feature_columns": FEATURE_COLUMNS,
        "model_params": {
            "algorithm": "RandomForestRegressor",
            "max_depth": 10,
            "n_estimators": 200,
            "random_state": 42,
        },
        "metrics": {
            "mse": round(mse, 6),
            "rmse": round(rmse, 4),
            "rmse_pct": round(rmse * 100, 2),
            "mae": round(mae, 4),
            "r2": round(r2, 4),
        },
        "dataset_stats": {
            "cleaned_profiles": int(len(df_cleaned)),
            "train_size": int(len(X_train)),
            "test_size": int(len(X_test)),
            "efficiency_min_pct": int(round(float(y.min()) * 100)),
            "efficiency_avg_pct": int(round(float(y.mean()) * 100)),
            "efficiency_max_pct": int(round(float(y.max()) * 100)),
            "efficiency_distribution": [round(v, 4) for v in efficiency_values],
            "feature_means": feature_means,
        },
        "feature_importances": feature_importances,
    }

    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    return {
        "model_path": str(model_path),
        "scaler_path": str(scaler_path),
        "metadata_path": str(metadata_path),
        "cleaned_profiles": metadata["dataset_stats"]["cleaned_profiles"],
        "rmse_pct": metadata["metrics"]["rmse_pct"],
        "r2": metadata["metrics"]["r2"],
    }


def main() -> None:
    backend_dir = Path(__file__).resolve().parent
    default_csv = backend_dir.parent / "Sleep_Efficiency.csv"
    default_artifacts = backend_dir / "ml" / "artifacts"

    parser = argparse.ArgumentParser(description="Train and export SleepSense Random Forest model.")
    parser.add_argument("--data", type=Path, default=default_csv, help="Path to Sleep_Efficiency.csv")
    parser.add_argument("--out", type=Path, default=default_artifacts, help="Output directory for joblib artifacts")
    args = parser.parse_args()

    if not args.data.exists():
        raise FileNotFoundError(f"Dataset CSV not found at: {args.data}")

    summary = train_and_export(args.data, args.out)
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
