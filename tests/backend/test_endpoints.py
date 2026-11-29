"""Pytest verification of authenticated ML prediction endpoints and fail-closed security."""

import os
import sys
import uuid
from pathlib import Path

os.environ.setdefault("ALLOW_SQLITE_OFFLINE", "true")
os.environ.setdefault("APP_ENV", "development")

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import pytest
from fastapi.testclient import TestClient

from admin.security import create_admin_token
from auth.security import hash_password
from auth.session_service import create_access_token
from backend.database.config import SessionLocal
from backend.database.models import Administrator, Doctor
from main import app


LOW_RISK_PAYLOAD = {
    "patient_reference_id": "PT-TEST-LOW-001",
    "age": 50.0,
    "anaemia": 0,
    "creatinine_phosphokinase": 168.0,
    "diabetes": 0,
    "ejection_fraction": 45.0,
    "high_blood_pressure": 0,
    "platelets": 276000.0,
    "serum_creatinine": 0.9,
    "serum_sodium": 140.0,
    "sex": 1,
    "smoking": 0,
}

HIGH_RISK_PAYLOAD = {
    "patient_reference_id": "PT-TEST-HIGH-001",
    "age": 75.0,
    "anaemia": 1,
    "creatinine_phosphokinase": 582.0,
    "diabetes": 1,
    "ejection_fraction": 20.0,
    "high_blood_pressure": 1,
    "platelets": 265000.0,
    "serum_creatinine": 2.5,
    "serum_sodium": 130.0,
    "sex": 1,
    "smoking": 1,
}


@pytest.fixture(scope="module")
def auth_headers():
    db = SessionLocal()
    doc_id = str(uuid.uuid4())
    email = f"pytest_doc_{doc_id[:8]}@hospital.org"
    doc = Doctor(
        doctor_id=doc_id,
        full_name="Dr. Endpoint Tester",
        email=email,
        password_hash=hash_password("TestPhysician2026!"),
        mobile="+15550000001",
        medical_degree="MD",
        registration_number=f"REG-EP-{doc_id[:8].upper()}",
        registration_council="Test Medical Board",
        email_verified=True,
        verification_status="APPROVED",
        is_active=True,
    )
    db.add(doc)
    db.commit()
    token = create_access_token(doctor_id=doc_id, email=email, full_name="Dr. Endpoint Tester")
    try:
        yield {"Authorization": f"Bearer {token}"}
    finally:
        db.query(Doctor).filter(Doctor.email.like("pytest_doc_%@hospital.org")).delete(synchronize_session=False)
        db.commit()
        db.close()


client = TestClient(app)


@pytest.mark.parametrize("endpoint", ["/predict", "/api/predict", "/predict-ann", "/api/predict-ann"])
def test_prediction_endpoints_fail_closed_unauthenticated(endpoint):
    resp = client.post(endpoint, json=LOW_RISK_PAYLOAD)
    assert resp.status_code == 401


@pytest.mark.parametrize("endpoint", ["/predict", "/api/predict"])
def test_logistic_regression_endpoints_authenticated(endpoint, auth_headers):
    for payload in (LOW_RISK_PAYLOAD, HIGH_RISK_PAYLOAD):
        resp = client.post(endpoint, json=payload, headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["model"] == "Logistic Regression"
        assert 0.0 <= data["predicted_probability"] <= 1.0
        assert data["predicted_class"] in (0, 1)


@pytest.mark.parametrize("endpoint", ["/predict-ann", "/api/predict-ann"])
def test_ann_research_endpoints_authenticated(endpoint, auth_headers):
    for payload in (LOW_RISK_PAYLOAD, HIGH_RISK_PAYLOAD):
        resp = client.post(endpoint, json=payload, headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert "Neural" in data["model"] or "ANN" in data["model"]
        assert 0.0 <= data["predicted_probability"] <= 1.0
        assert data["predicted_class"] in (0, 1)


def test_prediction_invalid_input_rejected(auth_headers):
    resp = client.post("/predict", json={"age": -10}, headers=auth_headers)
    assert resp.status_code == 422


@pytest.mark.parametrize(
    "header_value",
    ["Bearer completely-bogus-token-xyz", "Basic dXNlcjpwYXNz"],
)
def test_prediction_rejects_invalid_or_non_bearer_auth(header_value):
    resp = client.post(
        "/predict",
        json=LOW_RISK_PAYLOAD,
        headers={"Authorization": header_value},
    )
    assert resp.status_code == 401


def test_prediction_allows_authenticated_admin_token():
    db = SessionLocal()
    admin_id = str(uuid.uuid4())
    username = f"pytest_admin_{admin_id[:8]}"
    admin = Administrator(
        admin_id=admin_id,
        username=username,
        email=f"{username}@hospital.org",
        password_hash=hash_password("TestAdminPass2026!"),
        full_name="Pytest Admin",
        role="System Administrator",
        is_active=True,
    )
    db.add(admin)
    db.commit()
    token = create_admin_token(admin.admin_id, admin.username)
    try:
        resp = client.post(
            "/predict",
            json=LOW_RISK_PAYLOAD,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["patient_reference_id"] == LOW_RISK_PAYLOAD["patient_reference_id"]
        assert 0.0 <= data["predicted_probability"] <= 1.0
    finally:
        db.query(Administrator).filter(Administrator.admin_id == admin_id).delete(synchronize_session=False)
        db.commit()
        db.close()
