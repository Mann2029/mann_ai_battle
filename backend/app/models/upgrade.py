from datetime import datetime
from sqlalchemy import String, Text, ForeignKey, UniqueConstraint, Index
from sqlalchemy.orm import Mapped, mapped_column
from app.database.session import Base
from app.models import now


class LocationQR(Base):
    __tablename__ = "campus_location_qr_codes"
    id: Mapped[int] = mapped_column(primary_key=True)
    location_id: Mapped[int] = mapped_column(
        ForeignKey("campus_locations.id"), index=True
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    is_active: Mapped[bool] = mapped_column(default=True)
    created_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(default=now)
    revoked_at: Mapped[datetime | None]


class SLAPolicy(Base):
    __tablename__ = "sla_policies"
    __table_args__ = (UniqueConstraint("department_id", "priority", "policy_version"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    department_id: Mapped[int | None] = mapped_column(ForeignKey("departments.id"))
    priority: Mapped[str] = mapped_column(String(20))
    resolution_minutes: Mapped[int]
    escalation_interval_minutes: Mapped[int]
    policy_version: Mapped[int]
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(default=now)
    updated_at: Mapped[datetime] = mapped_column(default=now)


class Escalation(Base):
    __tablename__ = "complaint_escalations"
    __table_args__ = (UniqueConstraint("complaint_id", "escalation_level"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    complaint_id: Mapped[int] = mapped_column(ForeignKey("complaints.id"), index=True)
    escalation_level: Mapped[int]
    escalated_to: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(default=now)
    acknowledged_at: Mapped[datetime | None]


class DeadlineHistory(Base):
    __tablename__ = "complaint_deadline_history"
    id: Mapped[int] = mapped_column(primary_key=True)
    complaint_id: Mapped[int] = mapped_column(ForeignKey("complaints.id"), index=True)
    previous_deadline: Mapped[datetime | None]
    new_deadline: Mapped[datetime]
    changed_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(default=now)


class Verification(Base):
    __tablename__ = "complaint_resolution_verifications"
    id: Mapped[int] = mapped_column(primary_key=True)
    complaint_id: Mapped[int] = mapped_column(ForeignKey("complaints.id"), index=True)
    verified_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    verification_status: Mapped[str] = mapped_column(String(30))
    verification_notes: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(default=now)


class RecurringGroup(Base):
    __tablename__ = "recurring_issue_groups"
    __table_args__ = (
        UniqueConstraint("location_id", "category", "equipment_identifier"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    location_id: Mapped[int] = mapped_column(
        ForeignKey("campus_locations.id"), index=True
    )
    category: Mapped[str] = mapped_column(String(80))
    equipment_identifier: Mapped[str] = mapped_column(String(100), default="")
    incident_count: Mapped[int]
    analysis_start: Mapped[datetime]
    analysis_end: Mapped[datetime]
    first_detected_at: Mapped[datetime] = mapped_column(default=now)
    last_detected_at: Mapped[datetime] = mapped_column(default=now)
    status: Mapped[str] = mapped_column(String(30), default="OPEN")


class RecurringMember(Base):
    __tablename__ = "recurring_issue_members"
    recurring_issue_id: Mapped[int] = mapped_column(
        ForeignKey("recurring_issue_groups.id"), primary_key=True
    )
    complaint_id: Mapped[int] = mapped_column(
        ForeignKey("complaints.id"), primary_key=True
    )


class Recommendation(Base):
    __tablename__ = "maintenance_recommendations"
    id: Mapped[int] = mapped_column(primary_key=True)
    recurring_issue_id: Mapped[int] = mapped_column(
        ForeignKey("recurring_issue_groups.id"), index=True
    )
    recommendation: Mapped[str] = mapped_column(Text)
    recommendation_source: Mapped[str] = mapped_column(String(30))
    created_at: Mapped[datetime] = mapped_column(default=now)
    reviewed_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    reviewed_at: Mapped[datetime | None]
    status: Mapped[str] = mapped_column(String(30), default="PENDING")
