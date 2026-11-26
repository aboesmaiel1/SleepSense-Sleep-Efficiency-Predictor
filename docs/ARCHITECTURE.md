# SleepSense — System Architecture

This document describes the end-to-end technical architecture of **SleepSense**, including the frontend-to-backend request lifecycle, the 13-feature Random Forest inference pipeline, and the relational database schema.

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend — React 19 + Vite + Tailwind CSS"]
        UI["Auth Pages, 3-Step Wizard,\nSplit Dashboard & History"]
        AuthCtx["AuthContext\n(JWT in localStorage / sessionStorage)"]
        ApiClient["src/api/client.js\n(Fetch + Bearer Token)"]
        UI --> AuthCtx
        UI --> ApiClient
        AuthCtx --> ApiClient
    end

    subgraph API["Backend — Python FastAPI (Uvicorn)"]
        CORS["CORS Middleware"]
        AuthRouter["/api/auth Router\n(register, login, oauth, me)"]
        PredRouter["/api/predictions Router\n(predict, history, get, delete)"]
        AuthSvc["auth_service.py\n(bcrypt + PyJWT HS256)"]
        PredSvc["prediction_service.py\n(Persistence + Trend Analytics)"]

        CORS --> AuthRouter
        CORS --> PredRouter
        AuthRouter --> AuthSvc
        PredRouter --> AuthSvc
        PredRouter --> PredSvc
    end

    subgraph ML["ML Inference & Explainability (backend/ml/)"]
        Predictor["SleepEfficiencyPredictor\n(predictor.py)"]
        Scaler["scaler.joblib\n(MinMaxScaler)"]
        Model["rf_model.joblib\n(RandomForestRegressor\n200 trees, depth 10)"]
        Meta["model_metadata.json\n(370 profiles, importances,\npercentile distribution)"]

        Predictor --> Scaler
        Scaler --> Model
        Predictor --> Meta
    end

    subgraph DB["Persistence Layer (SQLAlchemy 2.0 ORM)"]
        SQLite["SQLite (sleepsense.db)\nSwappable to PostgreSQL via DATABASE_URL"]
    end

    ApiClient -- "HTTPS / JSON + Bearer JWT" --> CORS
    AuthSvc --> SQLite
    PredSvc --> SQLite
    PredSvc --> Predictor
```

---

## 2. ML Training & Inference Pipeline

The production training script (`backend/train_and_export.py`) reproduces the exact preprocessing and modeling steps from `forecast-sleep-efficiency-using-random-forest.ipynb`, guaranteeing zero training-serving skew.

```mermaid
flowchart TD
    CSV["Sleep_Efficiency.csv"] --> Encode["Binary Encoding\nGender -> sex (Male=1, Female=0)\nSmoking status -> smoking (Yes=1, No=0)"]
    Encode --> TimeExt["Datetime Hour Extraction\nBedtime -> Bedhour (0-23)\nWakeup time -> Wakehour (0-23)"]
    TimeExt --> Clean["Drop raw columns & NaN rows\nApply 1.5x IQR Outlier Filter (Q1=0.2, Q3=0.8)\nResult: 370 cleaned profiles"]
    Clean --> Split["Train / Test Split\n80% Train (296) / 20% Test (74)\nrandom_state=3897"]
    Split --> FitScaler["Fit MinMaxScaler on X_train\nExport -> backend/ml/artifacts/scaler.joblib"]
    FitScaler --> FitRF["Train RandomForestRegressor\nmax_depth=10, n_estimators=200, random_state=42\nExport -> backend/ml/artifacts/rf_model.joblib"]
    FitRF --> Eval["Test Evaluation\nRMSE: 4.2% | MAE: 3.37% | R2: 0.9022\nExport -> backend/ml/artifacts/model_metadata.json"]
```

### Strict 13-Feature Vector Order

Every request to `POST /api/predictions/predict` is validated by Pydantic (`backend/schemas/prediction.py`) and assembled into a `pandas.DataFrame` using the **exact** 13-column sequence expected by `scaler.joblib` and `rf_model.joblib`:

| Index | Column Name | Source / Encoding | Valid Range |
|---:|---|---|---|
| 1 | `Age` | Direct integer | `9` – `69` |
| 2 | `Sleep duration` | Direct float (hours) | `5.0` – `10.0` |
| 3 | `REM sleep percentage` | Direct float (or typical `23.0`) | `0` – `100` (stages sum = `100`) |
| 4 | `Deep sleep percentage` | Direct float (or typical `53.0`) | `0` – `100` (stages sum = `100`) |
| 5 | `Light sleep percentage` | Direct float (or typical `24.0`) | `0` – `100` (stages sum = `100`) |
| 6 | `Awakenings` | Direct float | `0` – `4` |
| 7 | `Caffeine consumption` | Direct float (mg/day) | `0` – `200` |
| 8 | `Alcohol consumption` | Direct float (drinks) | `0` – `5` |
| 9 | `Exercise frequency` | Direct float (days/wk) | `0` – `5` |
| 10 | `sex` | `"Male"` → `1`, `"Female"` → `0` | `0` or `1` |
| 11 | `smoking` | `"Smoker"` → `1`, `"Non-Smoker"` → `0` | `0` or `1` |
| 12 | `Bedhour` | Extracted hour from `bedtime` (`HH:MM`) | `0` – `23` |
| 13 | `Wakehour` | Extracted hour from `wakeup_time` (`HH:MM`) | `0` – `23` |

### Explainability Engine

After obtaining the predicted efficiency (`0.00–1.00`), `SleepEfficiencyPredictor` generates three structured insight blocks:
1. **Dataset Benchmark:** Computes the user's empirical percentile against the 370-profile `efficiency_distribution` stored in `model_metadata.json` (`dataset_min: 50`, `dataset_avg: 79`, `dataset_max: 99`).
2. **Key Impact Drivers:** Combines `rf_model.feature_importances_` with healthy domain baselines across Deep Sleep, Light Sleep, Awakenings, Lifestyle Habits, and Schedule/REM, returning the top 4 drivers ranked by model importance with sentiment tags (`+Strong Positive`, `+Healthy Low`, `+Supportive`, `Mild Drag`, `Major Drag`).
3. **Personalized Recommendations ("How to Reach 90%+"): ** Dynamically prioritizes up to 3 high-impact behavioral adjustments tailored to the user's negative or suboptimal inputs.

---

## 3. Database Schema (ERD)

Managed via SQLAlchemy 2.0 ORM (`backend/models/user.py` and `backend/models/prediction.py`). Tables are initialized automatically on FastAPI startup (`lifespan` → `init_db()`).

```mermaid
erDiagram
    USERS ||--o{ PREDICTIONS : "owns (nullable for guest)"

    USERS {
        int id PK "Auto-increment primary key"
        string first_name "Not null, max 100"
        string last_name "Not null, max 100"
        string email UK "Unique, indexed, lowercase"
        string hashed_password "Nullable for OAuth users, bcrypt"
        string auth_provider "local | google | apple"
        datetime created_at "UTC timestamp"
    }

    PREDICTIONS {
        int id PK "Auto-increment primary key"
        int user_id FK "References users.id (CASCADE), nullable"
        int age "9-69"
        string gender "Female | Male"
        string bedtime "HH:MM"
        string wakeup_time "HH:MM"
        int bedhour "0-23"
        int wakehour "0-23"
        float sleep_duration "5.0-10.0"
        float awakenings "0.0-4.0"
        float deep_sleep_pct "0-100"
        float rem_sleep_pct "0-100"
        float light_sleep_pct "0-100"
        float caffeine_intake "0-200"
        float alcohol_consumption "0-5"
        float exercise_frequency "0-5"
        string smoking_status "Non-Smoker | Smoker"
        float predicted_efficiency "0.00-1.00"
        int efficiency_percentage "0-100"
        string sleep_category "Optimal | Good | Fair | Poor Sleep"
        text impact_drivers "JSON-serialized ImpactDriver[]"
        text recommendations "JSON-serialized RecommendationsPayload"
        datetime created_at "UTC timestamp"
    }
```

### Switching from SQLite to PostgreSQL

`backend/database.py` isolates SQLite-specific flags (`check_same_thread=False`) behind a `DATABASE_URL.startswith("sqlite")` check and enables `pool_pre_ping=True` for external databases. Migrating to PostgreSQL requires only:
1. Installing `psycopg2-binary` (or `psycopg`).
2. Setting `DATABASE_URL=postgresql+psycopg2://user:password@host:5432/sleepsense`.

---

## 4. Security & Authentication Design

- **Password Hashing:** `bcrypt` with 12 salt rounds (`backend/services/auth_service.py`). Passwords are never stored or returned in plaintext.
- **JWT Tokens (`HS256`):** Signed with `JWT_SECRET_KEY`. Standard login issues a **24-hour** token (`expires_in: 86400`); selecting **Remember me for 30 days** issues a **30-day** token (`expires_in: 2592000`).
- **Guest vs. Authenticated Inference:** `POST /api/predictions/predict` uses `get_optional_current_user`. Requests without an `Authorization` header execute full ML inference and return `saved: false`. Requests with a valid Bearer token persist the result under `user_id` and return `saved: true`. Invalid or expired tokens return `401 Unauthorized`.
- **Ownership Isolation:** `GET /api/predictions/{id}` and `DELETE /api/predictions/{id}` filter by both `Prediction.id` and `Prediction.user_id == current_user.id`, returning `404 Not Found` if a user attempts to access another user's record.
