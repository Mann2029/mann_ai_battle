from datetime import datetime
from fastapi import APIRouter, Depends, Request, Query, HTTPException
from sqlalchemy import select
from app.database.session import db
from app.models import RecurringGroup, RecurringMember, Recommendation, Complaint
from app.api.dependencies import admin, output, serialized, paginate, get_or_404

router = APIRouter()


def filters(q, start, end, location_id, department_id):
    if start:
        q = q.where(RecurringGroup.analysis_end >= start)
    if end:
        q = q.where(RecurringGroup.analysis_start <= end)
    if location_id:
        q = q.where(RecurringGroup.location_id == location_id)
    if department_id:
        q = q.where(
            RecurringGroup.id.in_(
                select(RecurringMember.recurring_issue_id)
                .join(Complaint, Complaint.id == RecurringMember.complaint_id)
                .where(Complaint.department_id == department_id)
            )
        )
    return q


@router.get("/analytics/recurring-issues")
def groups(
    request: Request,
    start: datetime | None = None,
    end: datetime | None = None,
    location_id: int | None = None,
    department_id: int | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current=Depends(admin),
    session=Depends(db),
):
    q = filters(select(RecurringGroup), start, end, location_id, department_id)
    return paginate(
        q.order_by(RecurringGroup.id.desc()), session, request, page, page_size
    )


@router.get("/analytics/recurring-issues/{gid}")
def group(gid: int, request: Request, current=Depends(admin), session=Depends(db)):
    row = get_or_404(session, RecurringGroup, gid)
    result = serialized(row)
    result["complaint_ids"] = list(
        session.scalars(
            select(RecurringMember.complaint_id).where(
                RecurringMember.recurring_issue_id == gid
            )
        )
    )
    return output(result, request)


@router.get("/analytics/maintenance-recommendations")
def recommendations(
    request: Request,
    start: datetime | None = None,
    end: datetime | None = None,
    location_id: int | None = None,
    department_id: int | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current=Depends(admin),
    session=Depends(db),
):
    ids = filters(select(RecurringGroup.id), start, end, location_id, department_id)
    return paginate(
        select(Recommendation)
        .where(Recommendation.recurring_issue_id.in_(ids))
        .order_by(Recommendation.id.desc()),
        session,
        request,
        page,
        page_size,
    )
