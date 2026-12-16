from fastapi import APIRouter, Depends, Request, HTTPException, Header, Query
from sqlalchemy import select
from app.database.session import db
from app.models import (
    Complaint,
    History,
    Department,
    Comment,
    Feedback,
    AssignmentRecord,
)
from app.schemas import Report, Status, Assignment, Analysis
from app.schemas.campus import TextInput, FeedbackInput
from app.api.dependencies import (
    user,
    admin,
    visible,
    can_manage,
    complaint_query,
    serialized,
    output,
    paginate,
    notify,
    audit,
    get_or_404,
)
from app.services.workflow import allowed
from app.ai.gemini_client import classify
from app.services.upgrade import set_deadline

router = APIRouter()


@router.post("/complaints", status_code=201)
def create(
    body: Report,
    request: Request,
    idempotency_key: str = Header(min_length=8, max_length=80),
    current=Depends(user),
    session=Depends(db),
):
    old = session.scalar(
        select(Complaint).where(
            Complaint.user_id == current.id,
            Complaint.idempotency_key == idempotency_key,
        )
    )
    if old:
        if any(getattr(old, k) != v for k, v in body.model_dump().items()):
            raise HTTPException(409, "Idempotency payload mismatch")
        return output(serialized(old), request)
    if body.location_id:
        from app.models import Location

        location = session.get(Location, body.location_id)
        if not location or not location.verified or location.name != body.location:
            raise HTTPException(422, "Verified location mismatch")
    analysis = classify(body)
    routing = {
        "Electrical": "Electrical",
        "Water and plumbing": "Maintenance",
        "Infrastructure": "Maintenance",
        "Cleanliness": "Housekeeping",
        "Internet and Wi-Fi": "IT",
        "Classroom equipment": "IT",
        "Laboratory equipment": "Laboratory",
        "Safety and security": "Security",
        "Accessibility": "Student Services",
    }
    department = session.scalar(
        select(Department).where(
            Department.name == routing.get(analysis["category"], "")
        )
    )
    analysis["recommended_department_id"] = department.id if department else None
    analysis["emergency_notice"] = (
        "For immediate danger use verified emergency contacts. This is not emergency dispatch."
        if analysis["priority"] == "CRITICAL"
        or analysis["category"] == "Safety and security"
        else None
    )
    candidates = session.scalars(
        complaint_query(current)
        .where(
            Complaint.location == body.location,
            Complaint.status.notin_(["CLOSED", "REJECTED"]),
        )
        .limit(50)
    ).all()
    from difflib import SequenceMatcher

    duplicates = [
        r.id
        for r in candidates
        if SequenceMatcher(
            None, body.description.lower(), r.description.lower()
        ).ratio()
        > 0.8
    ]
    analysis["possible_duplicate_id"] = duplicates[0] if duplicates else None
    row = Complaint(
        **body.model_dump(),
        user_id=current.id,
        idempotency_key=idempotency_key,
        analysis=analysis,
    )
    session.add(row)
    session.flush()
    set_deadline(session, row, current, "Initial complaint deadline")
    session.add(History(complaint_id=row.id, actor_id=current.id, status="SUBMITTED"))
    return output(serialized(row), request)


@router.get("/complaints")
def listing(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: str | None = None,
    department_id: int | None = None,
    current=Depends(user),
    session=Depends(db),
):
    q = complaint_query(current)
    if status:
        q = q.where(Complaint.status == status)
    if department_id:
        q = q.where(Complaint.department_id == department_id)
    return paginate(q.order_by(Complaint.id.desc()), session, request, page, page_size)


@router.get("/complaints/{cid}")
def detail(cid: int, request: Request, current=Depends(user), session=Depends(db)):
    return output(serialized(visible(cid, current, session)), request)


@router.get("/complaints/{cid}/history")
def history(cid: int, request: Request, current=Depends(user), session=Depends(db)):
    visible(cid, current, session)
    return output(
        [
            serialized(r)
            for r in session.scalars(
                select(History).where(History.complaint_id == cid).order_by(History.id)
            )
        ],
        request,
    )


@router.patch("/complaints/{cid}/status")
def status(
    cid: int, body: Status, request: Request, current=Depends(user), session=Depends(db)
):
    row = visible(cid, current, session, True)
    if body.status in {"CLOSED", "REOPENED"}:
        if current.id != row.user_id and current.role != "ADMIN":
            raise HTTPException(403, "Reporter confirmation required")
    elif not can_manage(row, current, session):
        raise HTTPException(403, "Assigned staff required")
    if not allowed(row.status, body.status) or (
        body.status == "ASSIGNED" and not row.department_id
    ):
        raise HTTPException(409, "Invalid transition")
    if body.status == "REOPENED":
        set_deadline(session, row, current, "Reopened complaint", True)
    row.status = body.status
    session.add(History(complaint_id=cid, actor_id=current.id, status=body.status))
    notify(session, row.user_id, f"Complaint {cid}: {body.status}", "COMPLAINT_STATUS")
    audit(session, current, "complaint_status", cid)
    return output(serialized(row), request)


@router.post("/complaints/{cid}/assign")
def assign(
    cid: int,
    body: Assignment,
    request: Request,
    current=Depends(admin),
    session=Depends(db),
):
    row = visible(cid, current, session, True)
    get_or_404(session, Department, body.department_id)
    if row.status in {"CLOSED", "REJECTED", "RESOLVED"}:
        raise HTTPException(409, "Complaint is not assignable")
    row.department_id = body.department_id
    session.add(
        AssignmentRecord(
            complaint_id=cid, department_id=body.department_id, assigned_by=current.id
        )
    )
    from app.models import Member

    for member in session.scalars(
        select(Member).where(Member.department_id == body.department_id)
    ):
        notify(
            session,
            member.user_id,
            f"Complaint {cid} assigned to your department",
            "ASSIGNMENT",
        )
    audit(session, current, "complaint_assigned", cid)
    return output(serialized(row), request)


@router.patch("/complaints/{cid}/classification")
def classification(
    cid: int,
    body: Analysis,
    request: Request,
    current=Depends(user),
    session=Depends(db),
):
    row = visible(cid, current, session, True)
    if not can_manage(row, current, session):
        raise HTTPException(403, "Assigned staff required")
    row.analysis = {**body.model_dump(), "source": "staff"}
    if row.deadline_at is None:
        set_deadline(session, row, current, "Classification deadline")
    audit(session, current, "classification_corrected", cid)
    return output(serialized(row), request)


@router.post("/complaints/{cid}/comments", status_code=201)
def comment(
    cid: int,
    body: TextInput,
    request: Request,
    current=Depends(user),
    session=Depends(db),
):
    row = visible(cid, current, session)
    item = Comment(complaint_id=cid, user_id=current.id, text=body.text)
    session.add(item)
    session.flush()
    if current.id != row.user_id:
        notify(session, row.user_id, f"New comment on complaint {cid}", "COMMENT")
    return output(serialized(item), request)


@router.get("/complaints/{cid}/comments")
def comments(
    cid: int,
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current=Depends(user),
    session=Depends(db),
):
    visible(cid, current, session)
    return paginate(
        select(Comment).where(Comment.complaint_id == cid).order_by(Comment.id),
        session,
        request,
        page,
        page_size,
    )


@router.post("/complaints/{cid}/feedback", status_code=201)
def feedback(
    cid: int,
    body: FeedbackInput,
    request: Request,
    current=Depends(user),
    session=Depends(db),
):
    row = visible(cid, current, session)
    if row.user_id != current.id:
        raise HTTPException(403, "Reporter required")
    if row.status not in {"RESOLVED", "CLOSED"}:
        raise HTTPException(409, "Resolution required")
    item = Feedback(**body.model_dump(), complaint_id=cid, user_id=current.id)
    session.add(item)
    session.flush()
    return output(serialized(item), request)
