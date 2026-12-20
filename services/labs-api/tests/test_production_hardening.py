from __future__ import annotations

from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient
from jose import jwt

from app.core.config import settings
from app.core.rate_limit import SlidingWindowRateLimiter
from app.main import app


def test_health_and_security_headers():
    with TestClient(app) as client:
        resp = client.get("/health")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "ok"
        assert body["database_ready"] is True
        assert "supabase_auth_enabled" in body
        assert "supabase_storage_enabled" in body
        assert "ai_providers" in body
        assert resp.headers.get("x-content-type-options") == "nosniff"
        assert resp.headers.get("x-request-id")


def test_supabase_jwt_auth_provisioning_and_isolation(monkeypatch):
    test_secret = "unit-test-supabase-jwt-secret-32chars"
    monkeypatch.setattr(settings, "SUPABASE_JWT_SECRET", test_secret)

    now = datetime.now(timezone.utc)
    token_a = jwt.encode(
        {
            "sub": "11111111-2222-3333-4444-555555555555",
            "aud": "authenticated",
            "email": "ananya.india@codyssey.dev",
            "role": "authenticated",
            "user_metadata": {"full_name": "Ananya Verma"},
            "exp": now + timedelta(hours=1),
        },
        test_secret,
        algorithm="HS256",
    )
    token_b = jwt.encode(
        {
            "sub": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
            "aud": "authenticated",
            "email": "rohan.india@codyssey.dev",
            "role": "authenticated",
            "user_metadata": {"full_name": "Rohan Nair"},
            "exp": now + timedelta(hours=1),
        },
        test_secret,
        algorithm="HS256",
    )

    with TestClient(app) as client:
        # User A authenticates with Supabase JWT and gets auto-provisioned
        me_a = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_a}"})
        assert me_a.status_code == 200, me_a.text
        assert me_a.json()["email"] == "ananya.india@codyssey.dev"
        assert me_a.json()["full_name"] == "Ananya Verma"

        # User A uploads a validated PDF study note
        up_resp = client.post(
            "/api/v1/storage/upload",
            headers={"Authorization": f"Bearer {token_a}"},
            data={"category": "notes_pdf"},
            files={"file": ("decorators-notes.pdf", b"%PDF-1.4\n%test\n%%EOF", "application/pdf")},
        )
        assert up_resp.status_code == 200, up_resp.text
        file_id = up_resp.json()["id"]
        assert up_resp.json()["bucket"] == settings.SUPABASE_PRIVATE_BUCKET

        # Reject invalid MIME type for avatar
        bad_avatar = client.post(
            "/api/v1/storage/upload",
            headers={"Authorization": f"Bearer {token_a}"},
            data={"category": "avatar"},
            files={"file": ("malware.exe", b"MZ1234", "application/octet-stream")},
        )
        assert bad_avatar.status_code == 400

        # User B MUST NOT see or access User A's private file
        list_b = client.get("/api/v1/storage/files", headers={"Authorization": f"Bearer {token_b}"})
        assert list_b.status_code == 200
        assert all(item["id"] != file_id for item in list_b.json()["items"])

        signed_b = client.get(
            f"/api/v1/storage/files/{file_id}/signed-url",
            headers={"Authorization": f"Bearer {token_b}"},
        )
        assert signed_b.status_code == 404

        # User A can delete own file
        del_a = client.delete(
            f"/api/v1/storage/files/{file_id}",
            headers={"Authorization": f"Bearer {token_a}"},
        )
        assert del_a.status_code == 200


def test_supabase_es256_jwks_verification(monkeypatch):
    import base64
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives import serialization
    from app.core import security

    priv_key = ec.generate_private_key(ec.SECP256R1())
    pub_nums = priv_key.public_key().public_numbers()
    b64 = lambda n: base64.urlsafe_b64encode(n.to_bytes(32, "big")).rstrip(b"=").decode("ascii")
    jwk_public = {
        "kty": "EC",
        "crv": "P-256",
        "kid": "supa-test-es256-kid",
        "use": "sig",
        "alg": "ES256",
        "x": b64(pub_nums.x),
        "y": b64(pub_nums.y),
    }
    priv_pem = priv_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )

    supa_url = "https://exampleproj.supabase.co"
    monkeypatch.setattr(settings, "SUPABASE_URL", supa_url)
    monkeypatch.setattr(security, "_fetch_supabase_jwks", lambda force_refresh=False: [jwk_public])

    now = datetime.now(timezone.utc)
    valid_token = jwt.encode(
        {
            "sub": "99999999-8888-7777-6666-555555555555",
            "aud": "authenticated",
            "iss": f"{supa_url}/auth/v1",
            "email": "es256.learner@codyssey.dev",
            "exp": now + timedelta(hours=1),
        },
        priv_pem,
        algorithm="ES256",
        headers={"kid": "supa-test-es256-kid"},
    )
    claims = security.decode_token_claims(valid_token)
    assert claims is not None
    assert claims["sub"] == "99999999-8888-7777-6666-555555555555"
    assert claims["_provider"] == "supabase"

    # Reject token with wrong issuer
    wrong_iss_token = jwt.encode(
        {
            "sub": "99999999-8888-7777-6666-555555555555",
            "aud": "authenticated",
            "iss": "https://evil.supabase.co/auth/v1",
            "exp": now + timedelta(hours=1),
        },
        priv_pem,
        algorithm="ES256",
        headers={"kid": "supa-test-es256-kid"},
    )
    assert security.decode_token_claims(wrong_iss_token) is None


def test_database_lab_overview_fast_fails_in_production_without_mongo(monkeypatch):
    from time import perf_counter
    from app.devlabs import mongo_lab

    monkeypatch.setattr(settings, "NODE_ENV", "production")
    monkeypatch.setattr(settings, "DATABASE_MODE", "postgres")
    monkeypatch.setattr(settings, "LAB_MONGODB_URI", "")
    monkeypatch.setattr(mongo_lab, "_last_unreachable_at", 0.0)

    with TestClient(app) as client:
        t0 = perf_counter()
        resp = client.get("/api/v1/devlabs/database/overview")
        elapsed_ms = (perf_counter() - t0) * 1000.0
        assert resp.status_code == 200
        assert resp.json()["db_online"] is False
        assert elapsed_ms < 1000.0, f"Expected fast-fail < 1000ms, got {elapsed_ms:.1f}ms"


def test_sliding_window_rate_limiter():
    limiter = SlidingWindowRateLimiter()
    assert limiter.check("ip1", limit=2, window_seconds=60.0)[0] is True
    assert limiter.check("ip1", limit=2, window_seconds=60.0)[0] is True
    allowed, retry = limiter.check("ip1", limit=2, window_seconds=60.0)
    assert allowed is False
    assert retry >= 1
