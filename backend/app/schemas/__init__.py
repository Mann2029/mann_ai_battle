from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Register(Strict):
    username: str = Field(min_length=3, max_length=60, pattern=r"^[a-zA-Z0-9_]+$")
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class Login(Strict):
    identity: str = Field(max_length=254)
    password: str = Field(max_length=128)


class Token(Strict):
    refresh_token: str = Field(max_length=200)


class Report(Strict):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=10, max_length=5000)
    location: str = Field(min_length=1, max_length=200)
    location_id: int | None = Field(None, gt=0)
    equipment_identifier: str | None = Field(None, max_length=100)


class Status(Strict):
    status: Literal[
        "UNDER_REVIEW",
        "ASSIGNED",
        "IN_PROGRESS",
        "AWAITING_VERIFICATION",
        "RESOLVED",
        "CLOSED",
        "REOPENED",
        "REJECTED",
    ]


class Assignment(Strict):
    department_id: int


class Analysis(Strict):
    category: Literal[
        "Electrical",
        "Water and plumbing",
        "Infrastructure",
        "Cleanliness",
        "Internet and Wi-Fi",
        "Classroom equipment",
        "Laboratory equipment",
        "Safety and security",
        "Accessibility",
        "Other",
    ]
    priority: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    summary: str = Field(max_length=500)
    explanation: str = Field(max_length=500)
    manual_review: bool = True
