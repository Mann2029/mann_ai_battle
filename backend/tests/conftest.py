# ruff: noqa: E402
import os
from pathlib import Path
from dotenv import dotenv_values

for key, value in dotenv_values(".env.test").items():
    if value is not None:
        os.environ[key] = value
if not os.environ.get("DATABASE_URL", "").split("?")[0].endswith("/campusone_ai_test"):
    raise RuntimeError("Tests require the separate campusone_ai_test database")
import pytest
from fastapi.testclient import TestClient
from app.main import app, buckets
from app.database.session import Session
from app.models import User, Profile
from app.core.security import hasher


@pytest.fixture(autouse=True)
def reset_limits():
    buckets.clear()


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def accounts():
    from uuid import uuid4

    result = {}
    with Session.begin() as session:
        for role in ["STUDENT", "FACULTY", "DEPARTMENT_STAFF", "ADMIN", "OTHER"]:
            name = role.lower() + uuid4().hex[:12]
            row = User(
                username=name,
                email=name + "@example.com",
                password_hash=hasher.hash("Test-password-123"),
                role="STUDENT" if role == "OTHER" else role,
            )
            session.add(row)
            session.flush()
            session.add(Profile(user_id=row.id, semester=1))
            result[role] = {"id": row.id, "username": name}
    from app.core.security import access

    for value in result.values():
        value["headers"] = {"Authorization": "Bearer " + access(value["id"])}
    return result
