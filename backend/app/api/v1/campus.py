from datetime import datetime
from fastapi import APIRouter, Depends, Request, HTTPException, Query
from sqlalchemy import select, or_, func
from app.database.session import db
from app.models import (
    Department,
    Member,
    User,
    Location,
    Timetable,
    Resource,
    Emergency,
    Notification,
    Feedback,
    Profile,
    Audit,
)
from app.schemas.campus import (
    DepartmentInput,
    MemberInput,
    LocationInput,
    ScheduleInput,
    ResourceInput,
    EmergencyInput,
    Announcement,
    FeedbackInput,
)
from app.api.dependencies import (
    user,
    admin,
    faculty,
    output,
    serialized,
    paginate,
    get_or_404,
    audit,
    notify,
)

router = APIRouter()


@router.get("/departments")
def departments(request: Request, current=Depends(user), session=Depends(db)):
    return output(
        [
            serialized(r)
            for r in session.scalars(
                select(Department).order_by(Department.id).limit(100)
            )
        ],
        request,
    )


@router.get("/departments/{did}")
def department(did: int, request: Request, current=Depends(user), session=Depends(db)):
    return output(serialized(get_or_404(session, Department, did)), request)


@router.post("/departments", status_code=201)
def create_department(
    body: DepartmentInput, request: Request, current=Depends(admin), session=Depends(db)
):
    row = Department(**body.model_dump())
    session.add(row)
    session.flush()
    audit(session, current, "department_created", row.id)
    return output(serialized(row), request)


@router.patch("/departments/{did}")
def edit_department(
    did: int,
    body: DepartmentInput,
    request: Request,
    current=Depends(admin),
    session=Depends(db),
):
    row = get_or_404(session, Department, did)
    row.name = body.name
    audit(session, current, "department_updated", did)
    return output(serialized(row), request)


@router.post("/departments/{did}/members")
def member(
    did: int,
    body: MemberInput,
    request: Request,
    current=Depends(admin),
    session=Depends(db),
):
    get_or_404(session, Department, did)
    target = get_or_404(session, User, body.user_id)
    if target.role != "DEPARTMENT_STAFF":
        raise HTTPException(409, "Department staff role required")
    if not session.get(Member, (did, target.id)):
        session.add(Member(department_id=did, user_id=target.id))
    audit(session, current, "department_member_added", target.id)
    return output({}, request)


@router.delete("/departments/{did}/members/{uid}")
def remove_member(
    did: int, uid: int, request: Request, current=Depends(admin), session=Depends(db)
):
    session.delete(get_or_404(session, Member, (did, uid)))
    audit(session, current, "department_member_removed", uid)
    return output({}, request)


@router.get("/campus/locations")
def locations(
    request: Request,
    q: str = Query("", max_length=100),
    kind: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current=Depends(user),
    session=Depends(db),
):
    query = select(Location).where(Location.verified.is_(True))
    if q:
        query = query.where(Location.name.contains(q, autoescape=True))
    if kind:
        query = query.where(Location.kind == kind)
    return paginate(query.order_by(Location.id), session, request, page, page_size)


@router.post("/campus/locations", status_code=201)
def add_location(
    body: LocationInput, request: Request, current=Depends(admin), session=Depends(db)
):
    row = Location(**body.model_dump())
    session.add(row)
    session.flush()
    audit(session, current, "location_created", row.id)
    return output(serialized(row), request)


@router.patch("/campus/locations/{lid}")
def update_location(
    lid: int,
    body: LocationInput,
    request: Request,
    current=Depends(admin),
    session=Depends(db),
):
    row = get_or_404(session, Location, lid)
    for k, v in body.model_dump().items():
        setattr(row, k, v)
    audit(session, current, "location_updated", lid)
    return output(serialized(row), request)


def schedule_scope(current, session):
    q = select(Timetable)
    if current.role == "FACULTY":
        return q.where(Timetable.faculty_id == current.id)
    if current.role == "STUDENT":
        profile = session.get(Profile, current.id)
        return q.where(Timetable.semester == (profile.semester if profile else -1))
    return q


@router.get("/timetable")
def timetable(
    request: Request,
    day: int | None = Query(None, ge=0, le=6),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current=Depends(user),
    session=Depends(db),
):
    q = schedule_scope(current, session)
    if day is not None:
        q = q.where(Timetable.day == day)
    return paginate(
        q.order_by(Timetable.day, Timetable.start_time),
        session,
        request,
        page,
        page_size,
    )


@router.get("/timetable/upcoming")
def upcoming(request: Request, current=Depends(user), session=Depends(db)):
    from zoneinfo import ZoneInfo

    stamp = datetime.now(ZoneInfo("Asia/Kolkata"))
    rows = list(session.scalars(schedule_scope(current, session).limit(500)))
    rows.sort(
        key=lambda r: (
            (r.day - stamp.weekday()) % 7
            if r.day != stamp.weekday() or r.start_time >= stamp.time()
            else 7,
            r.start_time,
        )
    )
    return output([serialized(r) for r in rows[:10]], request)


def validate_schedule(body, session, exclude=None):
    teacher = get_or_404(session, User, body.faculty_id)
    get_or_404(session, Location, body.location_id)
    if teacher.role != "FACULTY":
        raise HTTPException(409, "Faculty account required")
    q = select(Timetable).where(
        Timetable.day == body.day,
        Timetable.start_time < body.end_time,
        Timetable.end_time > body.start_time,
        or_(
            Timetable.faculty_id == body.faculty_id,
            Timetable.location_id == body.location_id,
            Timetable.semester == body.semester,
        ),
    )
    if exclude:
        q = q.where(Timetable.id != exclude)
    if session.scalar(q):
        raise HTTPException(409, "Timetable conflict")


def schedule_notice(session, body):
    for uid in session.scalars(
        select(Profile.user_id).where(Profile.semester == body.semester)
    ):
        notify(session, uid, f"Timetable updated: {body.subject}", "TIMETABLE")
    notify(session, body.faculty_id, f"Timetable updated: {body.subject}", "TIMETABLE")


@router.post("/timetable", status_code=201)
def add_schedule(
    body: ScheduleInput, request: Request, current=Depends(admin), session=Depends(db)
):
    validate_schedule(body, session)
    row = Timetable(**body.model_dump())
    session.add(row)
    session.flush()
    schedule_notice(session, body)
    audit(session, current, "timetable_created", row.id)
    return output(serialized(row), request)


@router.patch("/timetable/{tid}")
def edit_schedule(
    tid: int,
    body: ScheduleInput,
    request: Request,
    current=Depends(admin),
    session=Depends(db),
):
    row = get_or_404(session, Timetable, tid)
    validate_schedule(body, session, tid)
    for k, v in body.model_dump().items():
        setattr(row, k, v)
    schedule_notice(session, body)
    audit(session, current, "timetable_updated", tid)
    return output(serialized(row), request)


@router.delete("/timetable/{tid}")
def delete_schedule(
    tid: int, request: Request, current=Depends(admin), session=Depends(db)
):
    row = get_or_404(session, Timetable, tid)
    schedule_notice(session, row)
    session.delete(row)
    audit(session, current, "timetable_deleted", tid)
    return output({}, request)


@router.get("/resources")
def resources(
    request: Request,
    subject: str | None = None,
    semester: int | None = Query(None, ge=1, le=12),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current=Depends(user),
    session=Depends(db),
):
    q = select(Resource)
    if subject:
        q = q.where(Resource.subject == subject)
    if semester:
        q = q.where(Resource.semester == semester)
    return paginate(q.order_by(Resource.id.desc()), session, request, page, page_size)


@router.post("/resources", status_code=201)
def add_resource(
    body: ResourceInput, request: Request, current=Depends(faculty), session=Depends(db)
):
    row = Resource(**body.model_dump(), user_id=current.id)
    session.add(row)
    session.flush()
    return output(serialized(row), request)


@router.patch("/resources/{rid}")
def edit_resource(
    rid: int,
    body: ResourceInput,
    request: Request,
    current=Depends(faculty),
    session=Depends(db),
):
    row = get_or_404(session, Resource, rid)
    if row.user_id != current.id and current.role != "ADMIN":
        raise HTTPException(404, "Resource not found")
    for k, v in body.model_dump().items():
        setattr(row, k, v)
    return output(serialized(row), request)


@router.get("/emergency/contacts")
def contacts(request: Request, session=Depends(db)):
    return output(
        [
            serialized(r)
            for r in session.scalars(
                select(Emergency).where(Emergency.verified.is_(True)).limit(100)
            )
        ],
        request,
    )


@router.post("/emergency/contacts", status_code=201)
def add_contact(
    body: EmergencyInput, request: Request, current=Depends(admin), session=Depends(db)
):
    row = Emergency(**body.model_dump())
    session.add(row)
    session.flush()
    audit(session, current, "emergency_contact_created", row.id)
    return output(serialized(row), request)


@router.patch("/emergency/contacts/{eid}")
def edit_contact(
    eid: int,
    body: EmergencyInput,
    request: Request,
    current=Depends(admin),
    session=Depends(db),
):
    row = get_or_404(session, Emergency, eid)
    for k, v in body.model_dump().items():
        setattr(row, k, v)
    audit(session, current, "emergency_contact_updated", eid)
    return output(serialized(row), request)


@router.get("/notifications")
def notifications(
    request: Request,
    unread: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current=Depends(user),
    session=Depends(db),
):
    q = select(Notification).where(Notification.user_id == current.id)
    if unread:
        q = q.where(Notification.read.is_(False))
    return paginate(
        q.order_by(Notification.id.desc()), session, request, page, page_size
    )


@router.patch("/notifications/{nid}/read")
def mark_read(nid: int, request: Request, current=Depends(user), session=Depends(db)):
    row = get_or_404(session, Notification, nid)
    if row.user_id != current.id:
        raise HTTPException(404, "Notification not found")
    row.read = True
    return output(serialized(row), request)


@router.post("/notifications/announcements")
def announce(
    body: Announcement, request: Request, current=Depends(admin), session=Depends(db)
):
    for uid in session.scalars(select(User.id).where(User.active.is_(True))):
        notify(session, uid, body.message, "ANNOUNCEMENT")
    audit(session, current, "announcement_created", "all")
    return output({}, request)


@router.post("/feedback", status_code=201)
def feedback(
    body: FeedbackInput, request: Request, current=Depends(user), session=Depends(db)
):
    row = Feedback(**body.model_dump(), user_id=current.id)
    session.add(row)
    session.flush()
    return output(serialized(row), request)


@router.get("/audit-logs")
def logs(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current=Depends(admin),
    session=Depends(db),
):
    return paginate(
        select(Audit).order_by(Audit.id.desc()), session, request, page, page_size
    )
