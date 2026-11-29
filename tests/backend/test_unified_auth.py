"""
Self-contained test script for Unified Login & Role-Based Auth.
Creates isolated temporary Admin and Doctor fixtures in the DB and cleans them up in finally.
"""
import os
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

os.environ.setdefault("ALLOW_SQLITE_OFFLINE", "true")
os.environ.setdefault("APP_ENV", "development")

from fastapi import HTTPException

from admin.security import verify_admin_token
from auth.router import doctor_login
from auth.schemas import DoctorLoginRequest
from auth.security import hash_password
from backend.database.config import SessionLocal
from backend.database.models import Administrator, Doctor


def run_tests():
    db = SessionLocal()
    print("=== STARTING UNIFIED LOGIN VERIFICATION TESTS ===")

    suffix = uuid.uuid4().hex[:8]
    admin_id = str(uuid.uuid4())
    admin_email = f"unified.admin.{suffix}@example.org"
    admin_pw = f"AdminPass!{suffix}1"

    approved_doc_id = str(uuid.uuid4())
    approved_email = f"unified.approved.{suffix}@example.org"
    approved_pw = f"DoctorPass!{suffix}1"

    pending_doc_id = str(uuid.uuid4())
    pending_email = f"unified.pending.{suffix}@example.org"
    pending_pw = f"PendingPass!{suffix}1"

    try:
        db.add(
            Administrator(
                admin_id=admin_id,
                username=f"unified_admin_{suffix}",
                email=admin_email,
                password_hash=hash_password(admin_pw),
                full_name="Test Unified Admin",
                role="System Administrator",
                is_active=True,
            )
        )
        db.add(
            Doctor(
                doctor_id=approved_doc_id,
                full_name="Dr. Approved Tester",
                email=approved_email,
                password_hash=hash_password(approved_pw),
                mobile="+15550001001",
                medical_degree="MD Cardiology",
                registration_number=f"REG-UA-{suffix.upper()}",
                registration_council="Test Medical Board",
                email_verified=True,
                verification_status="APPROVED",
                is_active=True,
                created_at=datetime.now(timezone.utc),
            )
        )
        db.add(
            Doctor(
                doctor_id=pending_doc_id,
                full_name="Dr. Pending Tester",
                email=pending_email,
                password_hash=hash_password(pending_pw),
                mobile="+15550001002",
                medical_degree="MBBS",
                registration_number=f"REG-UP-{suffix.upper()}",
                registration_council="Test Medical Board",
                email_verified=True,
                verification_status="PENDING",
                is_active=True,
                created_at=datetime.now(timezone.utc),
            )
        )
        db.commit()

        # 1. Admin login with correct password
        print(f"\n[Test 1] Administrator login ({admin_email})...")
        res = doctor_login(payload=DoctorLoginRequest(email=admin_email, password=admin_pw), db=db)
        assert res.role == "ADMIN", f"Expected role ADMIN, got {res.role}"
        assert res.admin is not None and res.admin.email == admin_email
        assert res.access_token and verify_admin_token(res.access_token) == admin_id
        print("PASS: Admin authenticated successfully. Role: ADMIN, Token verified.")

        # 2. Admin login with wrong password
        print("\n[Test 2] Administrator login with wrong password...")
        try:
            doctor_login(payload=DoctorLoginRequest(email=admin_email, password="WrongPassword123!"), db=db)
            assert False, "Should have raised 401"
        except HTTPException as e:
            assert e.status_code == 401, f"Expected 401, got {e.status_code}"
            print(f"PASS: Rejected with status {e.status_code}: {e.detail}")

        # 3. Doctor login (approved doctor)
        print(f"\n[Test 3] Doctor login ({approved_email})...")
        res_doc = doctor_login(payload=DoctorLoginRequest(email=approved_email, password=approved_pw), db=db)
        assert res_doc.role == "DOCTOR", f"Expected role DOCTOR, got {res_doc.role}"
        assert res_doc.doctor is not None and res_doc.doctor.email == approved_email
        assert res_doc.access_token is not None
        print(f"PASS: Doctor authenticated successfully. Role: DOCTOR, Name: {res_doc.doctor.full_name}")

        # 4. Doctor with wrong password
        print("\n[Test 4] Doctor login with wrong password...")
        try:
            doctor_login(payload=DoctorLoginRequest(email=approved_email, password="WrongPassword999!"), db=db)
            assert False, "Should have raised 401"
        except HTTPException as e:
            assert e.status_code == 401, f"Expected 401, got {e.status_code}"
            print(f"PASS: Rejected with status {e.status_code}: {e.detail}")

        # 5. Pending doctor rejection
        print(f"\n[Test 5] Pending doctor login attempt ({pending_email})...")
        try:
            doctor_login(payload=DoctorLoginRequest(email=pending_email, password=pending_pw), db=db)
            assert False, "Should have raised 403"
        except HTTPException as e:
            assert e.status_code == 403, f"Expected 403, got {e.status_code}"
            print(f"PASS: Rejected pending doctor with status {e.status_code}: {e.detail}")

        # 6. Non-existent user
        print("\n[Test 6] Non-existent user login attempt...")
        try:
            doctor_login(payload=DoctorLoginRequest(email=f"nobody.{suffix}@example.org", password="SomePassword123!"), db=db)
            assert False, "Should have raised 401"
        except HTTPException as e:
            assert e.status_code == 401, f"Expected 401, got {e.status_code}"
            print(f"PASS: Rejected non-existent user with status {e.status_code}: {e.detail}")

        print("\n=== ALL UNIFIED LOGIN TESTS PASSED SUCCESSFULLY! ===")
    finally:
        db.query(Doctor).filter(Doctor.doctor_id.in_([approved_doc_id, pending_doc_id])).delete(synchronize_session=False)
        db.query(Administrator).filter(Administrator.admin_id == admin_id).delete(synchronize_session=False)
        db.commit()
        db.close()


if __name__ == "__main__":
    run_tests()
