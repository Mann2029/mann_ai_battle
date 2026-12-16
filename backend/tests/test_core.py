import pytest
from pydantic import ValidationError
from app.schemas import Register, Analysis
from app.services.workflow import allowed
from app.core.security import access, decode, digest
from app.ai.gemini_client import classify
from app.schemas import Report


def test_token():
    assert decode(access(42)) == 42
    assert digest("a") != digest("b")


def test_roles_mass_assignment():
    with pytest.raises(ValidationError):
        Register(
            username="student",
            email="a@example.com",
            password="long-password",
            role="ADMIN",
        )


def test_lifecycle():
    assert allowed("RESOLVED", "REOPENED")
    assert not allowed("SUBMITTED", "CLOSED")


def test_fallback():
    assert classify(
        Report(title="Leak", description="Water leaking in classroom", location="A")
    )["manual_review"]


def test_invalid_ai():
    with pytest.raises(ValidationError):
        Analysis(category="invented", priority="URGENT", summary="", explanation="")
