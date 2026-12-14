# SleepSense — Sleep Efficiency Predictor

![Python](https://img.shields.io/badge/Python-3.9%2B-1B5E63?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-1B5E63?style=flat-square&logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-Random%20Forest-247A5B?style=flat-square&logo=scikitlearn&logoColor=white)
![React](https://img.shields.io/badge/React-19%20%2B%20Vite-132226?style=flat-square&logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-1B5E63?style=flat-square&logo=tailwindcss&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-SQLite%20%2F%20PostgreSQL-4B5659?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-Compose%20Ready-132226?style=flat-square&logo=docker&logoColor=white)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Azure%20Container%20Apps-247A5B?style=flat-square&logo=microsoftazure&logoColor=white)](https://sleepsense-demo.blueflower-3cbdf062.swedencentral.azurecontainerapps.io/)

> **🚀 Live Demo (Azure Container Apps):** [https://sleepsense-demo.blueflower-3cbdf062.swedencentral.azurecontainerapps.io/](https://sleepsense-demo.blueflower-3cbdf062.swedencentral.azurecontainerapps.io/)  
> **📘 Interactive Swagger API Docs:** [https://sleepsense-demo.blueflower-3cbdf062.swedencentral.azurecontainerapps.io/docs](https://sleepsense-demo.blueflower-3cbdf062.swedencentral.azurecontainerapps.io/docs)

**SleepSense** is a full-stack machine learning web application that predicts personal **sleep efficiency** (0%–100%) from 13 demographic, sleep schedule, sleep stage, and lifestyle habit features.

Trained on **370 cleaned sleep profiles** using a tuned **`RandomForestRegressor`** (`max_depth=10`, `n_estimators=200`, `random_state=42`) paired with a `MinMaxScaler`, SleepSense achieves **±4.2% RMSE** (`R² = 0.9022`) and pairs every forecast with an explainable dataset benchmark, feature-importance impact drivers, and actionable recommendations to reach 90%+ efficiency.

---

## Key Features

- **Guided 3-Step Predictor Wizard:** Clean, focused screens for **1. Personal Profile**, **2. Sleep Schedule & Stages**, and **3. Daily Lifestyle Habits**, with auto-calculated sleep duration and one-click typical sleep stages (`Deep 53% / REM 23% / Light 24%`).
- **Interactive Prediction Output Dashboard:** Split 2-column view featuring a circular efficiency gauge, **vs. Dataset Benchmark** percentile scale (`50% min`, `79% avg`, `99% max`), **Key Impact Drivers** (`+Strong Positive`, `+Healthy Low`, `Mild Drag`, `+Supportive`), dynamic **How to Reach 90%+** recommendations, and live **Re-Predict** what-if editing.
- **Authentication & Saved History:** Secure email/password registration and login (`bcrypt` + JWT with 24-hour or 30-day *Remember me* tokens), Google/Apple OAuth endpoint structure, guest prediction support, and a personal **My History** dashboard with averages and improvement trends.
- **Production-Ready Architecture:** Modular FastAPI backend (`models/`, `schemas/`, `routers/`, `services/`, `ml/`) using SQLite via SQLAlchemy ORM (ready to switch to PostgreSQL via `DATABASE_URL`) and a responsive React + Vite + Tailwind CSS frontend.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Machine Learning** | `scikit-learn` (`RandomForestRegressor`, `MinMaxScaler`), `pandas`, `numpy`, `joblib` |
| **Backend API** | Python 3.9–3.11, `FastAPI`, `Uvicorn`, `Pydantic v2`, `PyJWT`, `bcrypt` |
| **Database** | `SQLite` + `SQLAlchemy 2.0` ORM (PostgreSQL-ready via `DATABASE_URL`) |
| **Frontend** | `React 19`, `Vite 6`, `Tailwind CSS v4`, `React Router v7`, `lucide-react` |
| **Containerization** | `Docker`, multi-stage `Nginx` frontend build, `Docker Compose` |
| **Cloud Deployment** | `Azure Container Apps` (Consumption Plan), unified `Dockerfile.azure`, PowerShell lifecycle scripts |

---

## Installation & Running Instructions

### Option 1: Run Locally (Without Docker)

#### Prerequisites
- Python `3.9+` (tested on `3.9` and `3.11`)
- Node.js `20+` and `npm`

#### 1. Start the FastAPI Backend
```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# (Optional) Re-train and export ML artifacts from ../Sleep_Efficiency.csv
# Pre-trained artifacts already exist in backend/ml/artifacts/
python train_and_export.py

# Run the FastAPI server (auto-initializes sleepsense.db on startup)
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
- Backend API: `http://127.0.0.1:8000`
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`

#### 2. Start the React Frontend
Open a second terminal from the repository root:
```bash
cd frontend
npm install
npm run dev
```
- Frontend App: `http://127.0.0.1:5173`

*(To point the frontend to a different backend URL, set `VITE_API_BASE_URL` before building or running Vite.)*

---

### Option 2: Run with Docker Compose

#### Prerequisites
- Docker Desktop (or Docker Engine + Docker Compose v2)

```bash
# From the repository root
docker compose up --build
```
- Frontend App (Nginx): `http://localhost:3000`
- Backend API (FastAPI): `http://localhost:8000`
- Swagger Docs: `http://localhost:8000/docs`

SQLite data is persisted automatically in the `sleepsense_data` Docker volume. To stop and remove containers:
```bash
docker compose down
```

---

### Option 3: Deploy on Azure (Presentation-Only / Low Cost)

For live demos on an Azure subscription (such as Azure for Students) without leaving idle resources running:

```powershell
# Spin up single-container app on Azure Container Apps (Consumption Plan)
.\scripts\azure-up.ps1

# Optional: scale to zero between demo sessions
.\scripts\azure-scale-zero.ps1

# Delete the entire resource group after presenting ($0.00 ongoing cost)
.\scripts\azure-down.ps1
```

See the **[Azure Deployment Guide](docs/AZURE_DEPLOYMENT.md)** for full setup, budget alerts, and troubleshooting.

---

## Demo Screenshots

| Authentication (`/login`) | 3-Step Guided Wizard (`/`) |
| :---: | :---: |
| ![SleepSense Login Screen](docs/screenshots/login.png) | ![SleepSense 3-Step Predictor Wizard](docs/screenshots/wizard.png) |

| Prediction Output Dashboard | Saved Prediction History (`/history`) |
| :---: | :---: |
| ![SleepSense Prediction Output Dashboard](docs/screenshots/results.png) | ![SleepSense Saved History](docs/screenshots/history.png) |

---

## Project Structure

```text
.
├── Sleep_Efficiency.csv                              # Raw dataset used for training
├── forecast-sleep-efficiency-using-random-forest.ipynb # Original EDA & model notebook
├── docker-compose.yml                                # Multi-service Docker Compose setup
├── Dockerfile.azure                                  # Unified single-container build (React + FastAPI) for Azure
├── .dockerignore                                     # Root Docker ignore rules for Dockerfile.azure
├── .gitignore                                        # Git ignore rules (keeps .joblib artifacts)
├── README.md                                         # Project overview & setup guide
├── scripts/
│   ├── azure-up.ps1                                  # One-command Azure Container Apps spin-up
│   ├── azure-scale-zero.ps1                          # Scale Container App to zero replicas when idle
│   └── azure-down.ps1                                # Full Azure resource group teardown
├── docs/
│   ├── ARCHITECTURE.md                               # System architecture, ML pipeline & ERD
│   ├── API_DOCS.md                                   # Complete REST API reference
│   ├── AZURE_DEPLOYMENT.md                           # Presentation-only Azure deployment runbook
│   ├── USER_GUIDE.md                                 # Step-by-step end-user manual
│   └── screenshots/                                  # Application demo screenshots
├── backend/
│   ├── Dockerfile                                    # Python 3.11-slim FastAPI container
│   ├── requirements.txt                              # Python dependencies
│   ├── config.py                                     # Environment-driven app settings
│   ├── database.py                                   # SQLAlchemy engine & session setup
│   ├── main.py                                       # FastAPI app, CORS, lifespan, health & optional SPA serving
│   ├── train_and_export.py                           # Reproducible training & joblib export
│   ├── ml/
│   │   ├── predictor.py                              # Strict 13-feature inference & explainability
│   │   └── artifacts/
│   │       ├── rf_model.joblib                       # Trained RandomForestRegressor
│   │       ├── scaler.joblib                         # Fitted MinMaxScaler
│   │       └── model_metadata.json                   # Real dataset stats & feature importances
│   ├── models/
│   │   ├── user.py                                   # User ORM model
│   │   └── prediction.py                             # Prediction ORM model
│   ├── schemas/
│   │   ├── auth.py                                   # Pydantic auth request/response schemas
│   │   └── prediction.py                             # Pydantic prediction & history schemas
│   ├── services/
│   │   ├── auth_service.py                           # bcrypt hashing, JWT, OAuth & auth deps
│   │   └── prediction_service.py                     # Prediction persistence & trend analytics
│   └── routers/
│       ├── auth.py                                   # /api/auth/* endpoints
│       └── predictions.py                            # /api/predictions/* endpoints
└── frontend/
    ├── Dockerfile                                    # Multi-stage Node 20 -> Nginx container
    ├── nginx.conf                                    # SPA routing configuration
    ├── package.json                                  # Frontend dependencies & scripts
    ├── vite.config.js                                # Vite + Tailwind CSS v4 configuration
    ├── index.html                                    # HTML shell & Plus Jakarta Sans font
    └── src/
        ├── App.jsx                                   # Application routes
        ├── index.css                                 # SleepSense warm theme tokens
        ├── api/client.js                             # REST API client with JWT injection
        ├── context/AuthContext.jsx                   # Authentication state & session persistence
        ├── utils/sleepHelpers.js                     # Validation, duration calc & formatting
        ├── components/                               # Navbar, Stepper, Gauge, Benchmark, Drivers, Tips
        └── pages/                                    # Login, Register, Predictor, History, HowItWorks, Dataset
```

---

## Documentation

- **[System Architecture & Database ERD](docs/ARCHITECTURE.md)** — End-to-end data flow, ML pipeline, and relational database schema.
- **[REST API Reference](docs/API_DOCS.md)** — All `/api/auth` and `/api/predictions` endpoints, validation rules, and JSON payloads.
- **[Azure Deployment Guide](docs/AZURE_DEPLOYMENT.md)** — Single-container presentation-only Azure deployment & teardown guide.
- **[User Guide](docs/USER_GUIDE.md)** — How to navigate the wizard, enter sleep stages, and interpret efficiency scores and tips.

---

## Team Members

| Name | Role |
|---|---|
| Ahmed Salem | Machine Learning & Data Science |
| Ahmed Elwihidy | Backend & Database Engineering |
| Ahmed Ayman | Frontend & UI/UX Design |

---

## Limitations & Disclaimer

- **Wellness Estimation Only — Not Medical Advice:** SleepSense is an educational machine learning project designed to estimate sleep efficiency trends. It does **not** diagnose, treat, or prevent sleep disorders (such as insomnia or sleep apnea). Consult a qualified healthcare professional for medical sleep concerns.
- **Dataset Scope:** The model is trained on 370 cleaned profiles (`Age` 9–69, `Sleep duration` 5.0–10.0 hrs, `Awakenings` 0–4, `Caffeine` 0–200 mg). Predictions outside these validated ranges are rejected to avoid unreliable extrapolation.
- **Self-Reported Sleep Stages:** Users without a wearable tracker can use dataset average stage percentages (`Deep 53%`, `REM 23%`, `Light 24%`), which reduces individual stage precision compared to measured wearable readings.
- **OAuth Verification:** The `/api/auth/oauth` endpoint provides a clean production-ready schema and identity flow; before public deployment, configure `GOOGLE_OAUTH_CLIENT_ID` / `APPLE_OAUTH_CLIENT_ID` and enable full JWKS signature verification in `backend/services/auth_service.py`.
