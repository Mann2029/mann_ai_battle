import json
from datetime import datetime, timedelta, timezone
import jwt
import pytest
from app.core.config import settings
from app.ai import gemini_client
from app.schemas import Report


def test_expired_jwt(client, accounts):
    token = jwt.encode(
        {
            "sub": str(accounts["STUDENT"]["id"]),
            "iss": "campusone-api",
            "aud": "campusone-web",
            "iat": datetime.now(timezone.utc) - timedelta(hours=1),
            "exp": datetime.now(timezone.utc) - timedelta(seconds=1),
        },
        settings.jwt_secret_key,
        algorithm="HS256",
    )
    assert (
        client.get(
            "/api/v1/users/me", headers={"Authorization": "Bearer " + token}
        ).status_code
        == 401
    )


def test_ai_validation(monkeypatch):
    report = Report(title="Leak", description="A water pipe is leaking", location="A")
    monkeypatch.setattr(
        gemini_client,
        "generate",
        lambda *a, **k: json.dumps(
            {
                "category": "Electrical",
                "priority": "HIGH",
                "summary": "Issue",
                "explanation": "Evidence",
                "manual_review": False,
            }
        ),
    )
    assert gemini_client.classify(report)["source"] == "gemini"
    monkeypatch.setattr(
        gemini_client, "generate", lambda *a, **k: '{"category":"invented"}'
    )
    assert gemini_client.classify(report)["source"] == "fallback"


def test_ai_timeout(monkeypatch):
    import httpx

    monkeypatch.setattr(settings, "ai_enabled", True)
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")

    def failed(*a, **kw):
        raise httpx.ReadTimeout("timeout")

    monkeypatch.setattr(httpx.Client, "post", failed)
    assert gemini_client.generate("test", {}) is None


def test_rate_limit(client):
    from app.main import buckets

    for _ in range(15):
        assert (
            client.post(
                "/api/v1/auth/login", json={"identity": "missing", "password": "wrong"}
            ).status_code
            == 401
        )
    assert (
        client.post(
            "/api/v1/auth/login", json={"identity": "missing", "password": "wrong"}
        ).status_code
        == 429
    )
    buckets.clear()


def test_request_limit(client):
    assert (
        client.post("/api/v1/auth/login", content=b"x" * (7 * 1024 * 1024)).status_code
        == 413
    )


def test_cors(client):
    response = client.options(
        "/api/v1/users/me",
        headers={
            "Origin": "https://evil.invalid",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 400
    assert "access-control-allow-origin" not in response.headers


def test_deactivation(client, accounts):
    h = accounts["STUDENT"]["headers"]
    assert client.delete("/api/v1/users/me", headers=h).status_code == 200
    assert client.get("/api/v1/users/me", headers=h).status_code == 401


def test_registration_role_rejected(client):
    assert (
        client.post(
            "/api/v1/auth/register",
            json={
                "username": "intruder",
                "email": "intruder@example.com",
                "password": "Strong-password-123",
                "role": "ADMIN",
            },
        ).status_code
        == 422
    )


def test_schema_matches_migrations():
    from sqlalchemy import inspect
    from app.database.session import engine, Base

    inspector = inspect(engine)
    for name, table in Base.metadata.tables.items():
        assert name in inspector.get_table_names()
        assert {c.name for c in table.columns} == {
            c["name"] for c in inspector.get_columns(name)
        }
