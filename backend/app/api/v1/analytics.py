from fastapi import APIRouter, Depends, Request
from sqlalchemy import select, func
from app.database.session import db
from app.models import Complaint, History, Department, Item, User, ChatMessage
from app.api.dependencies import admin, output

router = APIRouter()


def distribution(session, column):
    return {
        str(k): v
        for k, v in session.execute(select(column, func.count()).group_by(column))
    }


@router.get("/analytics/overview")
def overview(request: Request, current=Depends(admin), session=Depends(db)):
    counts = distribution(session, Complaint.status)
    return output(
        {
            "total_complaints": sum(counts.values()),
            "open_complaints": sum(
                v
                for k, v in counts.items()
                if k not in {"CLOSED", "RESOLVED", "REJECTED"}
            ),
            "resolved_complaints": counts.get("RESOLVED", 0) + counts.get("CLOSED", 0),
            "complaints_by_status": counts,
            "lost_found_total": session.scalar(select(func.count(Item.id))),
            "items_returned": session.scalar(
                select(func.count(Item.id)).where(Item.status == "RETURNED")
            ),
            "active_users": session.scalar(
                select(func.count(User.id)).where(User.active.is_(True))
            ),
            "chat_messages": session.scalar(select(func.count(ChatMessage.id))),
        },
        request,
    )


@router.get("/analytics/complaints")
def complaints(request: Request, current=Depends(admin), session=Depends(db)):
    resolved = (
        select(History.complaint_id, func.min(History.created_at).label("resolved_at"))
        .where(History.status == "RESOLVED")
        .group_by(History.complaint_id)
        .subquery()
    )
    average = session.scalar(
        select(
            func.avg(
                func.timestampdiff(
                    __import__("sqlalchemy").text("SECOND"),
                    Complaint.created_at,
                    resolved.c.resolved_at,
                )
            )
        ).join(resolved, Complaint.id == resolved.c.complaint_id)
    )
    return output(
        {
            "category": distribution(
                session, Complaint.analysis["category"].as_string()
            ),
            "priority": distribution(
                session, Complaint.analysis["priority"].as_string()
            ),
            "locations": distribution(session, Complaint.location),
            "average_resolution_seconds": float(average)
            if average is not None
            else None,
        },
        request,
    )


@router.get("/analytics/departments")
def departments(request: Request, current=Depends(admin), session=Depends(db)):
    rows = session.execute(
        select(Department.id, Department.name, func.count(Complaint.id))
        .outerjoin(Complaint, Complaint.department_id == Department.id)
        .group_by(Department.id, Department.name)
    ).all()
    return output([{"id": i, "name": n, "complaints": c} for i, n, c in rows], request)
