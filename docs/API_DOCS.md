# SleepSense — REST API Reference

Base URL (local development): `http://127.0.0.1:8000`
Interactive OpenAPI / Swagger UI: `http://127.0.0.1:8000/docs`

---

## Conventions

- **Content Type:** All request and response bodies use `application/json`.
- **Authentication:** Protected endpoints require an `Authorization: Bearer <access_token>` header.
- **Common HTTP Status Codes:**
  - `200 OK` — Request succeeded.
  - `201 Created` — New user account registered.
  - `400 Bad Request` — Missing or invalid OAuth email claim.
  - `401 Unauthorized` — Missing, expired, or invalid JWT, or wrong login credentials.
  - `404 Not Found` — Prediction ID does not exist or is not owned by the authenticated user.
  - `409 Conflict` — Email address is already registered.
  - `422 Unprocessable Entity` — Pydantic validation error (returns structured field-level `detail` list).

---

## Health Endpoint

### `GET /api/health`
Verifies server health and confirms that `rf_model.joblib` and `scaler.joblib` are loaded in memory.

- **Auth:** None
- **Response (`200 OK`):**
```json
{
  "status": "ok",
  "app": "SleepSense API",
  "version": "1.0.0",
  "model_loaded": true
}
```

---

## Authentication Endpoints (`/api/auth`)

### 1. `POST /api/auth/register`
Creates a local user account with a `bcrypt`-hashed password and returns a 24-hour JWT access token.

- **Auth:** None
- **Validation Rules:**
  - `first_name`, `last_name`: non-empty strings (1–100 chars)
  - `email`: valid email address (normalized to lowercase; must be unique)
  - `password`: 8–72 characters
  - `confirm_password`: must exactly match `password`

**Request Body:**
```json
{
  "first_name": "Ahmed",
  "last_name": "Ayman",
  "email": "ahmed.ayman@example.com",
  "password": "SleepPass123!",
  "confirm_password": "SleepPass123!"
}
```

**Response (`201 Created`):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 86400,
  "user": {
    "id": 1,
    "first_name": "Ahmed",
    "last_name": "Ayman",
    "email": "ahmed.ayman@example.com",
    "auth_provider": "local",
    "created_at": "2026-11-26T18:30:00Z"
  }
}
```

---

### 2. `POST /api/auth/login`
Authenticates an existing local user and returns a JWT access token.

- **Auth:** None
- **Token Expiry:**
  - `remember_me: false` → `86400` seconds (24 hours)
  - `remember_me: true` → `2592000` seconds (30 days)

**Request Body:**
```json
{
  "email": "ahmed.ayman@example.com",
  "password": "SleepPass123!",
  "remember_me": true
}
```

**Response (`200 OK`):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 2592000,
  "user": {
    "id": 1,
    "first_name": "Ahmed",
    "last_name": "Ayman",
    "email": "ahmed.ayman@example.com",
    "auth_provider": "local",
    "created_at": "2026-11-26T18:30:00Z"
  }
}
```

---

### 3. `POST /api/auth/oauth`
Authenticates or provisions a user via Google or Apple OAuth (`hashed_password` is stored as `null`).

- **Auth:** None
- **Validation Rules:**
  - `provider`: `"google"` or `"apple"`
  - At least one of `id_token` or `access_token` (min 10 chars) must be provided
  - `email`: extracted from `id_token` claims or passed explicitly; required to identify the user

**Request Body:**
```json
{
  "provider": "google",
  "access_token": "google_oauth_token_example_12345",
  "email": "sara.hassan@gmail.com",
  "first_name": "Sara",
  "last_name": "Hassan",
  "remember_me": true
}
```

**Response (`200 OK`):** Same `TokenResponse` structure as `/api/auth/login` with `"auth_provider": "google"`.

---

### 4. `GET /api/auth/me`
Returns the profile of the currently authenticated user.

- **Auth:** Required (`Authorization: Bearer <token>`)
- **Response (`200 OK`):**
```json
{
  "id": 1,
  "first_name": "Ahmed",
  "last_name": "Ayman",
  "email": "ahmed.ayman@example.com",
  "auth_provider": "local",
  "created_at": "2026-11-26T18:30:00Z"
}
```

---

## Prediction Endpoints (`/api/predictions`)

### 1. `POST /api/predictions/predict`
Runs the 13-feature preprocessing pipeline, `MinMaxScaler`, and `RandomForestRegressor` to forecast sleep efficiency, compute benchmark percentiles, rank key impact drivers, and generate tailored recommendations.

- **Auth:** Optional (`Authorization: Bearer <token>`).
  - If authenticated: persists the record in the `predictions` table (`"saved": true`).
  - If guest (no header): returns the full forecast without saving (`"saved": false`, `"id": null`).

#### Validation Rules
| Field | Type | Constraint |
|---|---|---|
| `age` | `int` | `9` to `69` |
| `gender` | `string` | `"Female"` or `"Male"` |
| `bedtime` | `string` | 24-hour `"HH:MM"` (`00:00`–`23:59`) |
| `wakeup_time` | `string` | 24-hour `"HH:MM"` (`00:00`–`23:59`) |
| `sleep_duration` | `float` | `5.0` to `10.0` |
| `awakenings` | `float` | `0.0` to `4.0` |
| `use_typical_stages` | `bool` | Optional (default `false`). When `true` (or all 3 stage fields omitted), sets Deep `53.0`, REM `23.0`, Light `24.0` |
| `deep_sleep_pct` | `float` | `0`–`100`; `deep + rem + light` must equal `100` (±0.01) |
| `rem_sleep_pct` | `float` | `0`–`100` |
| `light_sleep_pct` | `float` | `0`–`100` |
| `caffeine_intake` | `float` | `0.0` to `200.0` (mg/day) |
| `alcohol_consumption` | `float` | `0.0` to `5.0` (drinks) |
| `exercise_frequency` | `float` | `0.0` to `5.0` (days/week) |
| `smoking_status` | `string` | `"Non-Smoker"` or `"Smoker"` |

**Request Body (Explicit Stages):**
```json
{
  "age": 32,
  "gender": "Female",
  "bedtime": "23:00",
  "wakeup_time": "06:30",
  "sleep_duration": 7.5,
  "awakenings": 1,
  "use_typical_stages": false,
  "deep_sleep_pct": 58,
  "rem_sleep_pct": 22,
  "light_sleep_pct": 20,
  "caffeine_intake": 25,
  "alcohol_consumption": 0,
  "exercise_frequency": 3,
  "smoking_status": "Non-Smoker"
}
```

**Request Body (Using Typical Dataset Stage Averages):**
```json
{
  "age": 28,
  "gender": "Female",
  "bedtime": "22:45",
  "wakeup_time": "06:45",
  "sleep_duration": 8.0,
  "awakenings": 0,
  "use_typical_stages": true,
  "caffeine_intake": 0,
  "alcohol_consumption": 0,
  "exercise_frequency": 4,
  "smoking_status": "Non-Smoker"
}
```

**Response (`200 OK`):**
```json
{
  "id": 1,
  "user_id": 1,
  "saved": true,
  "inputs": {
    "age": 32,
    "gender": "Female",
    "bedtime": "23:00",
    "wakeup_time": "06:30",
    "bedhour": 23,
    "wakehour": 6,
    "sleep_duration": 7.5,
    "awakenings": 1.0,
    "deep_sleep_pct": 58.0,
    "rem_sleep_pct": 22.0,
    "light_sleep_pct": 20.0,
    "caffeine_intake": 25.0,
    "alcohol_consumption": 0.0,
    "exercise_frequency": 3.0,
    "smoking_status": "Non-Smoker"
  },
  "predicted_efficiency": 0.89,
  "efficiency_percentage": 89,
  "sleep_category": "Optimal Sleep",
  "benchmark": {
    "dataset_min": 50,
    "dataset_avg": 79,
    "dataset_max": 99,
    "user_percentage": 89,
    "percentile": 69,
    "percentile_label": "Top 31%",
    "cleaned_profiles": 370,
    "model_rmse_pct": 4.2
  },
  "impact_drivers": [
    {
      "key": "deep_sleep",
      "title": "Deep Sleep · 58%",
      "value_label": "58%",
      "status_tag": "+Strong Positive",
      "sentiment": "positive",
      "impact_score": 77,
      "feature_importance": 0.6196,
      "detail": "Deep sleep at 58% exceeds the 53% dataset average, strongly supporting restorative efficiency."
    },
    {
      "key": "awakenings",
      "title": "Awakenings · 1×",
      "value_label": "1×",
      "status_tag": "Mild Drag",
      "sentiment": "warning",
      "impact_score": 58,
      "feature_importance": 0.1351,
      "detail": "1 nighttime awakening causes a mild efficiency dip compared to uninterrupted sleep."
    },
    {
      "key": "light_sleep",
      "title": "Light Sleep · 20%",
      "value_label": "20%",
      "status_tag": "+Healthy Low",
      "sentiment": "positive",
      "impact_score": 80,
      "feature_importance": 0.1185,
      "detail": "Light sleep at 20% is favorably low (dataset avg 24%), leaving more time for restorative stages."
    },
    {
      "key": "lifestyle_habits",
      "title": "Habits · 0 Alcohol, 3× Exercise",
      "value_label": "0 Alcohol, 3× Exercise",
      "status_tag": "+Supportive",
      "sentiment": "positive",
      "impact_score": 82,
      "feature_importance": 0.0497,
      "detail": "Low alcohol/caffeine and consistent weekly exercise actively support high sleep efficiency."
    }
  ],
  "recommendations": {
    "headline": "How to Reach 90%+",
    "summary": "You logged 1 awakening(s). Keeping your room cool (18-20°C), dark, and limiting fluids 90 minutes before bed helps reach 0 awakenings.",
    "tips": [
      {
        "title": "Eliminate Nighttime Awakenings",
        "description": "You logged 1 awakening(s). Keeping your room cool (18-20°C), dark, and limiting fluids 90 minutes before bed helps reach 0 awakenings.",
        "priority": "high",
        "category": "sleep_continuity"
      }
    ]
  },
  "created_at": "2026-11-26T18:34:00Z"
}
```

---

### 2. `GET /api/predictions/history`
Returns all saved predictions for the authenticated user ordered newest-first, along with summary analytics.

- **Auth:** Required (`Authorization: Bearer <token>`)
- **Response (`200 OK`):**
```json
{
  "summary": {
    "total_predictions": 2,
    "average_efficiency": 73.0,
    "best_efficiency": 91,
    "latest_efficiency": 91,
    "improvement_trend": 36.0,
    "trend_direction": "improving"
  },
  "predictions": [
    {
      "id": 2,
      "user_id": 1,
      "saved": true,
      "predicted_efficiency": 0.91,
      "efficiency_percentage": 91,
      "sleep_category": "Optimal Sleep",
      "created_at": "2026-11-26T18:35:00Z"
    }
  ]
}
```
*(Each element in `predictions` matches the full `PredictionResponse` schema shown above. `trend_direction` is one of `"improving"`, `"declining"`, `"stable"`, or `"insufficient_data"`.)*

---

### 3. `GET /api/predictions/{prediction_id}`
Retrieves a single saved prediction owned by the authenticated user.

- **Auth:** Required (`Authorization: Bearer <token>`)
- **Response (`200 OK`):** Full `PredictionResponse` object.
- **Response (`404 Not Found`):** If the ID does not exist or belongs to another user.

---

### 4. `DELETE /api/predictions/{prediction_id}`
Permanently deletes a saved prediction owned by the authenticated user.

- **Auth:** Required (`Authorization: Bearer <token>`)
- **Response (`200 OK`):**
```json
{
  "deleted": true,
  "id": 1,
  "message": "Prediction 1 deleted successfully."
}
```
