from datetime import datetime, time, timezone
from typing import Literal
from pydantic import Field, model_validator, field_validator
from app.schemas import Strict


class ProfileInput(Strict):
    display_name: str = Field("", max_length=100)
    semester: int | None = Field(None, ge=1, le=12)
    language: Literal["en", "hi", "gu"] = "en"


class PasswordInput(Strict):
    current_password: str = Field(max_length=128)
    new_password: str = Field(min_length=12, max_length=128)


class RoleInput(Strict):
    role: Literal["STUDENT", "FACULTY", "DEPARTMENT_STAFF", "ADMIN"]


class DepartmentInput(Strict):
    name: str = Field(min_length=2, max_length=100)


class MemberInput(Strict):
    user_id: int


class TextInput(Strict):
    text: str = Field(min_length=1, max_length=3000)


class FeedbackInput(TextInput):
    rating: int = Field(ge=1, le=5)


class LocationInput(Strict):
    name: str = Field(min_length=1, max_length=150)
    kind: Literal["BUILDING", "CLASSROOM", "LAB", "SERVICE"]
    building: str = Field(min_length=1, max_length=150)
    description: str = Field("", max_length=2000)
    verified: bool = False


class ItemInput(Strict):
    kind: Literal["LOST", "FOUND"]
    category: str = Field(min_length=1, max_length=80)
    description: str = Field(min_length=5, max_length=3000)
    color: str = Field("", max_length=80)
    location: str = Field(min_length=1, max_length=200)
    occurred_at: datetime
    private_details: str = Field("", max_length=2000)

    @field_validator("occurred_at")
    @classmethod
    def utc(cls, v):
        return v.astimezone(timezone.utc).replace(tzinfo=None) if v.tzinfo else v


class ClaimInput(Strict):
    evidence: str = Field(min_length=10, max_length=2000)


class ClaimDecision(Strict):
    status: Literal["APPROVED", "REJECTED"]


class ScheduleInput(Strict):
    subject: str = Field(min_length=1, max_length=150)
    semester: int = Field(ge=1, le=12)
    faculty_id: int
    location_id: int
    day: int = Field(ge=0, le=6)
    start_time: time
    end_time: time

    @model_validator(mode="after")
    def order(self):
        if self.start_time >= self.end_time:
            raise ValueError("End must follow start")
        return self


class ResourceInput(Strict):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field("", max_length=3000)
    subject: str = Field(min_length=1, max_length=150)
    semester: int = Field(ge=1, le=12)


class EmergencyInput(Strict):
    name: str = Field(min_length=1, max_length=100)
    phone: str = Field(min_length=3, max_length=30, pattern=r"^[+0-9 ()-]+$")
    location: str = Field(max_length=200)
    verified: bool = False


class Announcement(Strict):
    message: str = Field(min_length=1, max_length=500)


class MessageInput(TextInput):
    language: Literal["en", "hi", "gu"] = "en"
