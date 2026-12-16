from typing import Literal
from pydantic import Field
from app.schemas import Strict


class QRUpdate(Strict):
    active: bool


class SLAUpdate(Strict):
    resolution_minutes: int = Field(ge=1, le=525600)
    escalation_interval_minutes: int = Field(ge=1, le=525600)


class Extension(Strict):
    minutes: int = Field(ge=1, le=525600)
    reason: str = Field(min_length=10, max_length=500)


class Verify(Strict):
    action: Literal["CONFIRM", "REJECT", "REOPEN", "OVERRIDE_RESOLVE", "OVERRIDE_CLOSE"]
    reason: str = Field(min_length=10, max_length=2000)


class RepairNotes(Strict):
    description: str = Field(min_length=10, max_length=2000)
    resolution_notes: str = Field(min_length=10, max_length=2000)
