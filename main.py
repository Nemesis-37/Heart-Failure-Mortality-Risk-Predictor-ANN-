
import logging
import os
import sys
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

# Add project root and backend directory to sys.path early
_BASE_DIR = Path(__file__).resolve().parent
if str(_BASE_DIR / "backend") not in sys.path:
    sys.path.insert(0, str(_BASE_DIR / "backend"))
if str(_BASE_DIR) not in sys.path:
    sys.path.insert(0, str(_BASE_DIR))

import joblib
import pandas as pd
import torch
from dotenv import load_dotenv
from typing import Optional
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator

# Load .env as early as possible so ADMIN_EMAIL / ADMIN_PASSWORD are available
_ENV_PATH = _BASE_DIR / ".env"
if _ENV_PATH.exists():
    load_dotenv(dotenv_path=_ENV_PATH)

from models.ann_model import HeartFailureANN
from models.lr_explainer import explain_logistic_prediction
from backend.database.config import (
    Base,
    DB_DATABASE,
    DB_SERVER,
    SessionLocal,
    engine,
    get_db,
    test_db_connection,
)
import backend.database.models  # ensure all ORM models are registered with Base.metadata
from backend.database.models import Administrator, Doctor

logger = logging.getLogger(__name__)

# Project paths
BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"

# Existing Logistic Regression artifacts
LR_MODEL_PATH = MODELS_DIR / "logistic_regression_pipeline.joblib"
LR_FEATURES_PATH = MODELS_DIR / "feature_names.joblib"

# Saved ANN artifacts
ANN_MODEL_PATH = MODELS_DIR / "ann_model.pth"
ANN_SCALER_PATH = MODELS_DIR / "ann_scaler.joblib"
ANN_FEATURES_PATH = MODELS_DIR / "ann_feature_names.joblib"

# Load Logistic Regression
lr_model = joblib.load(LR_MODEL_PATH)
lr_feature_names = joblib.load(LR_FEATURES_PATH)

# Load the trained ANN and its matching preprocessing artifacts
ann_scaler = joblib.load(ANN_SCALER_PATH)
ann_feature_names = joblib.load(ANN_FEATURES_PATH)

ann_model = HeartFailureANN()
ann_model.load_state_dict(
    torch.load(
        ANN_MODEL_PATH,
        map_location="cpu",
        weights_only=True,
    )
)
ann_model.eval()

def _seed_admin_on_startup() -> None:
    """
    Seed or synchronise the administrator account from environment variables.

    Uses direct SQLite access when SQLAlchemy cannot resolve the clinical schema
    (SQL Server offline / SQLite fallback mode).

    Rules:
    - Runs only when ADMIN_EMAIL and ADMIN_PASSWORD are both present in env.
    - If no Administrator row exists for ADMIN_EMAIL: creates one.
    - If a row already exists: updates password_hash and ensures is_active=True.
    - Silently skips if Argon2id native support is unavailable.
    - Never prints the password to logs.
    """
    admin_email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    admin_password = os.getenv("ADMIN_PASSWORD", "").strip()
    if not admin_email or not admin_password:
        logger.info("Admin auto-seed skipped: ADMIN_EMAIL or ADMIN_PASSWORD not set.")
        return

    force_sync = os.getenv("FORCE_ADMIN_PASSWORD_SYNC", "").strip().lower() in ("true", "1", "yes")

    try:
        from auth.security import hash_password

        admin_username = os.getenv("ADMIN_USERNAME", admin_email.split("@")[0]).strip()
        admin_full_name = os.getenv("ADMIN_FULL_NAME", "Hospital Administrator").strip()
        hashed = hash_password(admin_password)

        # Primary: SQLAlchemy SessionLocal (works for SQL Server, PostgreSQL, and SQLite)
        if engine is not None:
            db = SessionLocal()
            try:
                existing = db.query(Administrator).filter(
                    Administrator.email == admin_email
                ).first()

                if existing:
                    if force_sync:
                        existing.password_hash = hashed
                    existing.username = admin_username
                    existing.is_active = True
                    db.commit()
                    logger.info(f"[startup] Administrator verified ({engine.dialect.name}): {admin_email}")
                else:
                    admin = Administrator(
                        admin_id=str(uuid.uuid4()),
                        username=admin_username,
                        email=admin_email,
                        password_hash=hashed,
                        full_name=admin_full_name,
                        role="Super Administrator",
                        is_active=True,
                        created_at=datetime.now(timezone.utc),
                    )
                    db.add(admin)
                    db.commit()
                    logger.info(f"[startup] Administrator created ({engine.dialect.name}): {admin_email}")
                return
            except Exception as db_exc:
                db.rollback()
                logger.warning(f"[startup] Database admin seed error: {db_exc}")
            finally:
                db.close()

        # Development / offline fallback: direct SQLite
        db_path = BASE_DIR / "clinical_local.db"
        if db_path.exists():
            import sqlite3 as _sqlite3
            conn = _sqlite3.connect(str(db_path))
            cur = conn.cursor()
            try:
                cur.execute(
                    "SELECT admin_id FROM Administrators WHERE email = ?", (admin_email,)
                )
                existing = cur.fetchone()
                now_str = datetime.now(timezone.utc).isoformat()
                if existing:
                    if force_sync:
                        cur.execute(
                            "UPDATE Administrators SET password_hash=?, username=?, full_name=?, is_active=1 WHERE email=?",
                            (hashed, admin_username, admin_full_name, admin_email),
                        )
                    else:
                        cur.execute(
                            "UPDATE Administrators SET username=?, full_name=?, is_active=1 WHERE email=?",
                            (admin_username, admin_full_name, admin_email),
                        )
                    logger.info(f"[startup] Administrator verified (SQLite): {admin_email}")
                else:
                    cur.execute(
                        """INSERT INTO Administrators
                           (admin_id, username, email, password_hash, full_name, role, is_active, created_at)
                           VALUES (?, ?, ?, ?, ?, ?, 1, ?)""",
                        (str(uuid.uuid4()), admin_username, admin_email, hashed, admin_full_name,
                         "Super Administrator", now_str),
                    )
                    logger.info(f"[startup] Administrator created (SQLite): {admin_email}")
                conn.commit()
            except Exception as sq_err:
                logger.warning(f"[startup] SQLite admin seed error: {sq_err}")
            finally:
                conn.close()
    except Exception as exc:
        logger.warning(f"[startup] Admin seed skipped due to error: {exc}")


def _seed_demo_doctor_on_startup() -> None:
    """
    Ensure the synthetic demo physician account (dr.carter@hospital.org) exists
    with password 'demo-doctor-2026' and verification_status='APPROVED'.
    Enables instant Quick Demo Access when running in development or when DEMO_MODE=true in environment.
    """
    is_prod = os.getenv("APP_ENV", "development").lower() == "production" or bool(os.getenv("RENDER"))
    demo_allowed = os.getenv("DEMO_MODE", "").strip().lower() in ("true", "1", "yes") or not is_prod
    if not demo_allowed:
        logger.info("[startup] Production mode active and DEMO_MODE is false: demo doctor seeding is skipped.")
        return
    try:
        from auth.security import hash_password

        demo_email = "dr.carter@hospital.org"
        demo_password = "demo-doctor-2026"
        hashed = hash_password(demo_password)
        now_str = datetime.now(timezone.utc).isoformat()

        # Primary: SQLAlchemy SessionLocal (works for SQL Server, PostgreSQL, and SQLite)
        if engine is not None:
            db = SessionLocal()
            try:
                doc = db.query(Doctor).filter(Doctor.email == demo_email).first()
                if doc:
                    doc.password_hash = hashed
                    doc.full_name = "Dr. Julian Carter, MD"
                    doc.email_verified = True
                    doc.verification_status = "APPROVED"
                    doc.is_active = True
                    doc.username = "dr_carter"
                    db.commit()
                else:
                    new_doc = Doctor(
                        doctor_id=str(uuid.uuid4()),
                        full_name="Dr. Julian Carter, MD",
                        email=demo_email,
                        password_hash=hashed,
                        mobile="+1 (555) 019-2834",
                        medical_degree="MD, FACC",
                        registration_number="DEMO-CARTER-2026",
                        registration_council="Medical Licensing Board",
                        username="dr_carter",
                        email_verified=True,
                        verification_status="APPROVED",
                        is_active=True,
                        created_at=datetime.now(timezone.utc),
                    )
                    db.add(new_doc)
                    db.commit()
                logger.info(f"[startup] Demo doctor verified/synced ({engine.dialect.name}): dr.carter@hospital.org")
                return
            except Exception as _db_err:
                db.rollback()
                logger.warning(f"[startup] Demo doctor database seed error: {_db_err}")
            finally:
                db.close()

        # Development / offline fallback: direct SQLite
        db_path = BASE_DIR / "clinical_local.db"
        if db_path.exists():
            import sqlite3 as _sqlite3
            conn = _sqlite3.connect(str(db_path))
            cur = conn.cursor()
            try:
                cur.execute("SELECT doctor_id FROM Doctors WHERE lower(email) = ?", (demo_email,))
                existing = cur.fetchone()
                if existing:
                    cur.execute(
                        """UPDATE Doctors SET password_hash=?, full_name='Dr. Julian Carter, MD',
                           email_verified=1, verification_status='APPROVED', is_active=1
                           WHERE lower(email)=?""",
                        (hashed, demo_email),
                    )
                else:
                    cur.execute(
                        """INSERT INTO Doctors
                           (doctor_id, full_name, email, password_hash, mobile, medical_degree,
                            registration_number, registration_council, username, email_verified,
                            verification_status, is_active, created_at)
                           VALUES (?, 'Dr. Julian Carter, MD', ?, ?, '+1 (555) 019-2834',
                            'MD, FACC', 'DEMO-CARTER-2026', 'Medical Licensing Board', 'dr_carter',
                            1, 'APPROVED', 1, ?)""",
                        (str(uuid.uuid4()), demo_email, hashed, now_str),
                    )
                conn.commit()
                logger.info("[startup] Demo doctor verified/synced (SQLite): dr.carter@hospital.org")
            except Exception as _sq_err:
                logger.warning(f"[startup] SQLite demo doctor seed error: {_sq_err}")
            finally:
                conn.close()
    except Exception as exc:
        logger.warning(f"[startup] Demo doctor seed skipped: {exc}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """FastAPI lifespan: ensure tables exist via Alembic / create_all, then seed admin and demo doctor on startup."""
    try:
        if engine is not None:
            # 1. Prefer existing Alembic migration workflow for PostgreSQL
            alembic_migrated = False
            if engine.dialect.name == "postgresql":
                try:
                    from alembic import command
                    from alembic.config import Config

                    alembic_cfg_path = BASE_DIR / "alembic.ini"
                    if alembic_cfg_path.exists():
                        alembic_cfg = Config(str(alembic_cfg_path))
                        command.upgrade(alembic_cfg, "head")
                        logger.info(f"[startup] Alembic migrations upgraded to head successfully ({engine.dialect.name}).")
                        alembic_migrated = True
                except Exception as _alembic_err:
                    logger.info(f"[startup] Alembic migration notice: {_alembic_err}. Verifying schema with Base.metadata.create_all.")

            # 2. Schema check / create_all to guarantee all 6 tables exist (PostgreSQL / SQLite / fallback)
            if not alembic_migrated:
                Base.metadata.create_all(bind=engine)
                logger.info(f"[startup] Database tables verified/created via Base.metadata.create_all ({engine.dialect.name}).")
        else:
            logger.warning("[startup] Database engine is None; skipping schema initialization.")
    except Exception as _schema_err:
        logger.warning(f"[startup] Table creation check notice: {_schema_err}")

    _seed_admin_on_startup()
    _seed_demo_doctor_on_startup()
    yield


app = FastAPI(
    title="Heart Failure Mortality Predictor",
    description="Educational machine-learning prototype, not a clinical tool.",
    version="1.0.0",
    lifespan=lifespan,
)

is_prod_env = os.getenv("APP_ENV", "development").lower() == "production" or bool(os.getenv("RENDER"))
raw_origins = os.getenv("ALLOWED_ORIGINS", "").strip()
frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")

# Explicit canonical production domain
TRUSTED_PROD_ORIGIN = "https://heart-failure-mortality-risk-predictor.onrender.com"

# Build hardened origin allowlist
if is_prod_env:
    # In production: strictly allow configured trusted production origins only; do NOT allow localhost or arbitrary *.onrender.com subdomains
    prod_origins = [TRUSTED_PROD_ORIGIN]
    if frontend_url:
        prod_origins.append(frontend_url)
    if raw_origins:
        prod_origins.extend([o.strip().rstrip("/") for o in raw_origins.split(",") if o.strip()])
    allowed_origins = list(dict.fromkeys(prod_origins))
    cors_origin_regex = None  # No wildcard regex in production; strictly adhere to trusted allowlist
else:
    # In development: allow local developer loopback ports and trusted test origins
    dev_origins = [
        TRUSTED_PROD_ORIGIN,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]
    if frontend_url:
        dev_origins.append(frontend_url)
    if raw_origins:
        dev_origins.extend([o.strip().rstrip("/") for o in raw_origins.split(",") if o.strip()])
    allowed_origins = list(dict.fromkeys(dev_origins))
    # In dev, regex is restricted to localhost / 127.0.0.1 on any port only
    cors_origin_regex = r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=cors_origin_regex,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=[
        "Authorization",
        "Content-Type",
        "Accept",
        "Origin",
        "X-Requested-With",
        "Access-Control-Request-Method",
        "Access-Control-Request-Headers",
    ],
)

# Mount Doctor Authentication Router (both root /auth and /api/auth)
try:
    from auth.router import router as auth_router
    app.include_router(auth_router)
    app.include_router(auth_router, prefix="/api")
    logger.info("[startup] Authentication router mounted successfully at /auth and /api/auth.")
except Exception as _auth_err:
    logger.error(f"[startup] CRITICAL: Failed to mount auth router: {_auth_err}")
    if is_prod_env:
        raise RuntimeError(f"CRITICAL: Production startup failed - auth router could not load: {_auth_err}") from _auth_err
    logger.warning(f"Auth router deferred: {_auth_err}")

# Mount Administrator Verification Router (both root /admin and /api/admin)
try:
    from admin.router import router as admin_router
    app.include_router(admin_router)
    app.include_router(admin_router, prefix="/api")
    logger.info("[startup] Administrator router mounted successfully at /admin and /api/admin.")
except Exception as _admin_err:
    logger.error(f"[startup] CRITICAL: Failed to mount admin router: {_admin_err}")
    if is_prod_env:
        raise RuntimeError(f"CRITICAL: Production startup failed - admin router could not load: {_admin_err}") from _admin_err
    logger.warning(f"Admin router deferred: {_admin_err}")

# Mount Protected Clinical Router (Assessments, Dashboard, History, Stats)
try:
    from clinical.router import router as clinical_router
    app.include_router(clinical_router)
    app.include_router(clinical_router, prefix="/api")
    logger.info("[startup] Clinical router mounted successfully at /assessments and /api/assessments.")
except Exception as _clin_err:
    logger.error(f"[startup] CRITICAL: Failed to mount clinical router: {_clin_err}")
    if is_prod_env:
        raise RuntimeError(f"CRITICAL: Production startup failed - clinical router could not load: {_clin_err}") from _clin_err
    logger.warning(f"Clinical router deferred: {_clin_err}")


def get_auth_doctor(
    authorization: Optional[str] = Header(None, description="Bearer <doctor_access_token>"),
):
    """
    Require an authenticated, authorized physician or administrator Bearer token.
    Never permits unauthenticated prediction requests.
    """
    if not authorization or not isinstance(authorization, str) or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Physician authorization required. Expected 'Bearer <token>'.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = authorization.split("Bearer ", 1)[1].strip()

    # 1. Allow Super Administrator session tokens to perform clinical predictions
    try:
        from admin.security import verify_admin_token
        admin_id = verify_admin_token(token)
        if admin_id:
            class _AdminAuthProxy:
                doctor_id = admin_id
                full_name = "Hospital Administrator"
                email = "admin@hospital.org"
                is_active = True
                verification_status = "APPROVED"
                role = "ADMIN"
            return _AdminAuthProxy()
    except Exception:
        pass

    # 2. Enforce physician authentication and credential checks
    from auth.dependencies import get_current_doctor
    db = SessionLocal()
    try:
        return get_current_doctor(authorization=authorization, db=db)
    finally:
        db.close()


class PatientData(BaseModel):
    patient_reference_id: Optional[str] = Field(None, description="Compulsory patient tracking ID (e.g. PT-2026-001)")
    patient_reference: Optional[str] = Field(None, description="Compulsory patient tracking ID alias")
    age: float = Field(..., ge=1, le=120)
    anaemia: int = Field(..., ge=0, le=1)
    creatinine_phosphokinase: float = Field(..., ge=1)
    diabetes: int = Field(..., ge=0, le=1)
    ejection_fraction: float = Field(..., ge=1, le=100)
    high_blood_pressure: int = Field(..., ge=0, le=1)
    platelets: float = Field(..., ge=1)
    serum_creatinine: float = Field(..., ge=0.1)
    serum_sodium: float = Field(..., ge=50, le=200)
    sex: int = Field(..., ge=0, le=1)
    smoking: int = Field(..., ge=0, le=1)

    @model_validator(mode="after")
    def validate_compulsory_patient_ref(self):
        ref = self.patient_reference_id or self.patient_reference
        if not ref or not str(ref).strip():
            raise ValueError("Patient Reference ID is compulsory. Please supply a valid identifier (e.g. PT-2026-001).")
        cleaned = str(ref).strip()
        self.patient_reference_id = cleaned
        self.patient_reference = cleaned
        return self


HeartFailureInput = PatientData


def prepare_input(patient: PatientData, feature_names):
    patient_data = patient.model_dump()

    missing = set(feature_names) - set(patient_data)
    if missing:
        raise ValueError(f"Missing features: {sorted(missing)}")

    return pd.DataFrame(
        [[patient_data[name] for name in feature_names]],
        columns=feature_names,
    )


@app.get("/")
def home():
    frontend_index = FRONTEND_DIST / "index.html"
    if frontend_index.exists():
        from starlette.responses import FileResponse
        return FileResponse(str(frontend_index))
    return {
        "message": "Heart Failure Mortality Predictor API is running"
    }


@app.get("/health")
@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "logistic_regression_loaded": lr_model is not None,
        "ann_loaded": True,
        "feature_count": len(ann_feature_names),
    }


@app.get("/db-health")
@app.get("/api/db-health")
def db_health():
    """
    Test database connectivity and return live status.
    Accurately reports whether PostgreSQL (clinical schema) or offline fallback SQLite is active.
    """
    try:
        result = test_db_connection()
        if result.get("status") == "connected":
            return {
                "status": "connected",
                "database": result.get("database"),
                "dialect": result.get("dialect", engine.dialect.name),
                "message": result.get("message", "Database connection successful"),
            }
        else:
            raise HTTPException(
                status_code=500,
                detail=result,
            )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail={
                "status": "disconnected",
                "database": "clinical_local.db" if engine and engine.dialect.name == "sqlite" else DB_DATABASE,
                "dialect": engine.dialect.name if engine else "none",
                "message": f"Database connection error: {str(exc)}",
            },
        )


@app.get("/health/db")
def health_db():
    """Test database connectivity and return detailed diagnostics."""
    try:
        result = test_db_connection()
        is_connected = result.get("status") == "connected"
        active_db = result.get("database", "clinical_local.db" if engine and engine.dialect.name == "sqlite" else DB_DATABASE)
        return {
            "status": "connected" if is_connected else "disconnected",
            "database": active_db,
            "dialect": result.get("dialect", engine.dialect.name if engine else "none"),
            "server": DB_SERVER if (engine and engine.dialect.name != "sqlite") else "local-file",
            "message": result.get("message", "Database connection verified successfully."),
        }
    except Exception as exc:
        return {
            "status": "error",
            "detail": str(exc),
            "message": (
                "Could not connect to database. Ensure the service is running "
                "and dependencies are installed."
            ),
        }


@app.post("/predict")
@app.post("/api/predict")
def predict_logistic_regression(patient: PatientData, current_doctor = Depends(get_auth_doctor)):
    """Protected Logistic Regression prediction endpoint requiring authenticated physician."""
    try:
        input_data = prepare_input(patient, lr_feature_names)

        prediction = int(lr_model.predict(input_data)[0])
        probability = float(
            lr_model.predict_proba(input_data)[0][1]
        )
        explanation = explain_logistic_prediction(lr_model, input_data, lr_feature_names)

        return {
            "model": "Logistic Regression",
            "patient_reference_id": patient.patient_reference_id,
            "predicted_class": prediction,
            "predicted_label": (
                "Death event predicted"
                if prediction == 1
                else "No death event predicted"
            ),
            "predicted_probability": round(probability, 4),
            "threshold": 0.5,
            "prediction_timestamp": datetime.now(timezone.utc).isoformat(),
            "baseline_intercept": explanation["baseline_intercept"],
            "logit": explanation["logit"],
            "reconstructed_logit": explanation["reconstructed_logit"],
            "logit_reconstruction_error": explanation["logit_reconstruction_error"],
            "feature_contributions": explanation["feature_contributions"],
            "notice": (
                "Educational prototype only; "
                "not for medical decisions."
            ),
        }

    except Exception as exc:
        logger.exception("Logistic Regression prediction failed")
        raise HTTPException(
            status_code=500,
            detail="Prediction failed. Please try again.",
        ) from exc


predict = predict_logistic_regression


@app.post("/predict-ann")
@app.post("/api/predict-ann")
def predict_ann(patient: PatientData, current_doctor = Depends(get_auth_doctor)):
    """Protected ANN prediction endpoint requiring authenticated physician."""
    try:
        input_data = prepare_input(patient, ann_feature_names)

        # Apply the scaler fitted during ANN training
        scaled_data = ann_scaler.transform(input_data)

        input_tensor = torch.tensor(
            scaled_data,
            dtype=torch.float32,
        )

        # Run inference with the saved trained weights
        with torch.inference_mode():
            raw_output = ann_model(input_tensor)
            probability = float(torch.sigmoid(raw_output).item())

        prediction = int(probability >= 0.5)

        return {
            "model": "Artificial Neural Network",
            "patient_reference_id": patient.patient_reference_id,
            "predicted_class": prediction,
            "predicted_label": (
                "Death event predicted"
                if prediction == 1
                else "No death event predicted"
            ),
            "predicted_probability": round(probability, 4),
            "notice": (
                "Educational prototype only; "
                "not for medical decisions."
            ),
        }

    except Exception as exc:
        logger.exception("ANN prediction failed")
        raise HTTPException(
            status_code=500,
            detail="ANN prediction failed. Please try again.",
        ) from exc


# ---------------------------------------------------------------------------
# Serve React Frontend Build (Production / Render single-service deployment)
# ---------------------------------------------------------------------------
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"
if FRONTEND_DIST.exists():
    from fastapi.staticfiles import StaticFiles
    from starlette.responses import FileResponse

    if (FRONTEND_DIST / "assets").exists():
        app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        # Do not intercept API, auth, admin, health, docs routes
        if full_path.startswith(("api", "auth", "admin", "docs", "openapi.json", "health", "predict", "db-health")):
            raise HTTPException(status_code=404, detail="Not Found")
        target_file = FRONTEND_DIST / full_path
        if target_file.is_file():
            return FileResponse(str(target_file))
        return FileResponse(str(FRONTEND_DIST / "index.html"))


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    reload_flag = False if os.getenv("RENDER") or os.getenv("APP_ENV") == "production" else True

    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=reload_flag,
    )


