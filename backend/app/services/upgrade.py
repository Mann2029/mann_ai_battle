import secrets
from datetime import timedelta
from sqlalchemy import select
from app.core.security import digest
from app.models import (
    LocationQR,
    Location,
    SLAPolicy,
    DeadlineHistory,
    Escalation,
    Complaint,
    User,
    Member,
    now,
)
from app.api.dependencies import notify

DEFAULT_MINUTES = {"CRITICAL": 120, "HIGH": 480, "MEDIUM": 1440, "LOW": 4320}


def issue_qr(session, location, actor):
    raw = secrets.token_urlsafe(32)
    row = LocationQR(
        location_id=location.id,
        token_hash=digest(raw),
        created_by=actor.id,
        is_active=True,
    )
    session.add(row)
    session.flush()
    return row, raw


def resolve_qr(session, token):
    if len(token) > 128 or len(token) < 20:
        return None
    row = session.scalar(
        select(LocationQR).where(
            LocationQR.token_hash == digest(token), LocationQR.is_active.is_(True)
        )
    )
    if not row:
        return None
    location = session.get(Location, row.location_id)
    return location if location and location.verified else None


def policy(session, priority, department_id=None):
    q = select(SLAPolicy).where(
        SLAPolicy.priority == priority, SLAPolicy.is_active.is_(True)
    )
    if department_id:
        row = session.scalar(
            q.where(SLAPolicy.department_id == department_id)
            .order_by(SLAPolicy.policy_version.desc())
            .limit(1)
        )
        if row:
            return row
    return session.scalar(
        q.where(SLAPolicy.department_id.is_(None))
        .order_by(SLAPolicy.policy_version.desc())
        .limit(1)
    )


def set_deadline(session, complaint, actor, reason, reset=False):
    selected = policy(
        session, complaint.analysis.get("priority", "MEDIUM"), complaint.department_id
    )
    minutes = (
        selected.resolution_minutes
        if selected
        else DEFAULT_MINUTES.get(complaint.analysis.get("priority"), 1440)
    )
    if complaint.deadline_at and not reset:
        return
    previous = complaint.deadline_at
    complaint.deadline_at = now() + timedelta(minutes=minutes)
    if complaint.original_deadline_at is None:
        complaint.original_deadline_at = complaint.deadline_at
    complaint.sla_policy_id = selected.id if selected else None
    complaint.sla_policy_version = selected.policy_version if selected else 0
    complaint.escalation_level = 0
    session.add(
        DeadlineHistory(
            complaint_id=complaint.id,
            previous_deadline=previous,
            new_deadline=complaint.deadline_at,
            changed_by=actor.id,
            reason=reason,
        )
    )


def extend(session, complaint, actor, minutes, reason):
    old = complaint.deadline_at
    complaint.deadline_at = max(old or now(), now()) + timedelta(minutes=minutes)
    session.add(
        DeadlineHistory(
            complaint_id=complaint.id,
            previous_deadline=old,
            new_deadline=complaint.deadline_at,
            changed_by=actor.id,
            reason=reason,
        )
    )


def process_escalations(session, limit=100):
    rows = list(
        session.scalars(
            select(Complaint)
            .where(
                Complaint.deadline_at < now(),
                Complaint.status.notin_(["RESOLVED", "CLOSED", "REJECTED"]),
            )
            .order_by(Complaint.deadline_at, Complaint.id)
            .limit(limit)
            .with_for_update(skip_locked=True)
        )
    )
    for row in rows:
        selected = (
            session.get(SLAPolicy, row.sla_policy_id) if row.sla_policy_id else None
        )
        interval = selected.escalation_interval_minutes if selected else 60
        level = min(
            2, 1 + int((now() - row.deadline_at).total_seconds() // (interval * 60))
        )
        if level <= row.escalation_level:
            continue
        recipients = []
        if level == 1 and row.department_id:
            recipients = list(
                session.scalars(
                    select(Member.user_id).where(
                        Member.department_id == row.department_id
                    )
                )
            )
        if level == 2 or not recipients:
            recipients = list(
                session.scalars(
                    select(User.id).where(User.role == "ADMIN", User.active.is_(True))
                )
            )
        for next_level in range(row.escalation_level + 1, level + 1):
            session.add(
                Escalation(
                    complaint_id=row.id,
                    escalation_level=next_level,
                    escalated_to=recipients[0] if recipients else None,
                    reason="Resolution deadline exceeded",
                )
            )
        for uid in set(recipients):
            notify(
                session,
                uid,
                f"Complaint {row.id} overdue: escalation level {level}",
                "ESCALATION",
            )
        row.escalation_level = level
    return len(rows)
