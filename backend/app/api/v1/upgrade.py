from fastapi import (
    APIRouter,
    Depends,
    Request,
    HTTPException,
    Query,
    UploadFile,
    File,
    Form,
)
from sqlalchemy import select
from app.database.session import db
from app.models import (
    Location,
    LocationQR,
    Complaint,
    SLAPolicy,
    Escalation,
    DeadlineHistory,
    Verification,
    Attachment,
    History,
    Emergency,
    now,
)
from app.schemas.upgrade import QRUpdate, SLAUpdate, Extension, Verify, RepairNotes
from app.api.dependencies import (
    user,
    admin,
    visible,
    can_manage,
    serialized,
    output,
    paginate,
    audit,
    notify,
    get_or_404,
)
from app.services.upgrade import issue_qr, resolve_qr, extend, set_deadline
from app.storage.files import save_upload

router = APIRouter()


@router.get("/campus/locations/qr/{token}")
def qr_resolve(token: str, request: Request, session=Depends(db)):
    location = resolve_qr(session, token)
    if not location:
        raise HTTPException(404, "QR location unavailable")
    return output(serialized(location), request)


@router.post("/campus/locations/{lid}/qr", status_code=201)
def qr_create(lid: int, request: Request, current=Depends(admin), session=Depends(db)):
    location = get_or_404(session, Location, lid)
    if not location.verified:
        raise HTTPException(409, "Location must be verified")
    row, token = issue_qr(session, location, current)
    audit(session, current, "qr_created", row.id)
    return output(
        {"id": row.id, "location_id": lid, "token": token, "is_active": True}, request
    )


@router.patch("/campus/locations/{lid}/qr")
def qr_update(
    lid: int,
    body: QRUpdate,
    request: Request,
    current=Depends(admin),
    session=Depends(db),
):
    get_or_404(session, Location, lid)
    rows = list(
        session.scalars(
            select(LocationQR).where(LocationQR.location_id == lid).with_for_update()
        )
    )
    if body.active:
        row, token = issue_qr(session, session.get(Location, lid), current)
        for old in rows:
            old.is_active = False
            old.revoked_at = now()
        audit(session, current, "qr_regenerated", row.id)
        return output({"id": row.id, "token": token, "location_id": lid}, request)
    for row in rows:
        row.is_active = False
        row.revoked_at = now()
    audit(session, current, "qr_revoked", lid)
    return output({"revoked": len(rows)}, request)


@router.get("/admin/sla-policies")
def sla_policies(request: Request, current=Depends(admin), session=Depends(db)):
    return output(
        [
            serialized(r)
            for r in session.scalars(
                select(SLAPolicy).order_by(SLAPolicy.id).limit(100)
            )
        ],
        request,
    )


@router.patch("/admin/sla-policies/{pid}")
def sla_update(
    pid: int,
    body: SLAUpdate,
    request: Request,
    current=Depends(admin),
    session=Depends(db),
):
    old = session.scalar(select(SLAPolicy).where(SLAPolicy.id == pid).with_for_update())
    if not old:
        raise HTTPException(404, "Policy not found")
    old.is_active = False
    row = SLAPolicy(
        department_id=old.department_id,
        priority=old.priority,
        policy_version=old.policy_version + 1,
        is_active=True,
        **body.model_dump(),
    )
    session.add(row)
    session.flush()
    audit(session, current, "sla_policy_updated", row.id)
    return output(serialized(row), request)


@router.get("/complaints/{cid}/escalations")
def escalations(cid: int, request: Request, current=Depends(user), session=Depends(db)):
    visible(cid, current, session)
    return output(
        [
            serialized(r)
            for r in session.scalars(
                select(Escalation)
                .where(Escalation.complaint_id == cid)
                .order_by(Escalation.id)
            )
        ],
        request,
    )


@router.get("/admin/escalations")
def all_escalations(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current=Depends(admin),
    session=Depends(db),
):
    return paginate(
        select(Escalation).order_by(Escalation.id.desc()),
        session,
        request,
        page,
        page_size,
    )


@router.post("/complaints/{cid}/deadline-extension")
def extension(
    cid: int,
    body: Extension,
    request: Request,
    current=Depends(user),
    session=Depends(db),
):
    row = visible(cid, current, session, True)
    if not can_manage(row, current, session):
        raise HTTPException(403, "Staff required")
    if row.status in {"RESOLVED", "CLOSED", "REJECTED"}:
        raise HTTPException(409, "Complaint no longer open")
    extend(session, row, current, body.minutes, body.reason)
    audit(session, current, "deadline_extended", cid)
    return output(serialized(row), request)


@router.get("/complaints/{cid}/deadline-history")
def deadline_history(
    cid: int, request: Request, current=Depends(user), session=Depends(db)
):
    visible(cid, current, session)
    return output(
        [
            serialized(r)
            for r in session.scalars(
                select(DeadlineHistory)
                .where(DeadlineHistory.complaint_id == cid)
                .order_by(DeadlineHistory.id)
            )
        ],
        request,
    )


@router.post("/complaints/{cid}/repair-evidence", status_code=201)
def repair_evidence(
    cid: int,
    request: Request,
    file: UploadFile = File(),
    description: str = Form(...),
    resolution_notes: str = Form(...),
    current=Depends(user),
    session=Depends(db),
):
    row = visible(cid, current, session, True)
    if not can_manage(row, current, session):
        raise HTTPException(403, "Assigned staff required")
    if row.status != "IN_PROGRESS":
        raise HTTPException(409, "Complaint must be in progress")
    notes = RepairNotes(description=description, resolution_notes=resolution_notes)
    name, mime, size = save_upload(file, True)
    item = Attachment(
        user_id=current.id,
        complaint_id=cid,
        filename=name,
        mime=mime,
        size=size,
        purpose="REPAIR_EVIDENCE",
    )
    session.add(item)
    session.flush()
    from app.models import Comment

    session.add(
        Comment(
            complaint_id=cid,
            user_id=current.id,
            text=notes.description + "; " + notes.resolution_notes,
        )
    )
    audit(session, current, "repair_evidence_uploaded", cid)
    return output(serialized(item), request)


@router.post("/complaints/{cid}/verification")
def verify(
    cid: int, body: Verify, request: Request, current=Depends(user), session=Depends(db)
):
    row = visible(cid, current, session, True)
    action = body.action
    if action in {"CONFIRM", "REJECT", "REOPEN"} and current.id != row.user_id:
        raise HTTPException(403, "Reporter required")
    if action.startswith("OVERRIDE") and current.role != "ADMIN":
        raise HTTPException(403, "Administrator required")
    if (
        action in {"CONFIRM", "REJECT", "OVERRIDE_RESOLVE"}
        and row.status != "AWAITING_VERIFICATION"
    ):
        raise HTTPException(409, "Not awaiting verification")
    if action == "REOPEN" and row.status not in {"RESOLVED", "CLOSED"}:
        raise HTTPException(409, "Not resolved")
    if action == "OVERRIDE_CLOSE" and row.status != "RESOLVED":
        raise HTTPException(409, "Not resolved")
    status = {
        "CONFIRM": "RESOLVED",
        "REJECT": "REOPENED",
        "REOPEN": "REOPENED",
        "OVERRIDE_RESOLVE": "RESOLVED",
        "OVERRIDE_CLOSE": "CLOSED",
    }[action]
    item = Verification(
        complaint_id=cid,
        verified_by=current.id,
        verification_status=action,
        verification_notes=body.reason,
    )
    session.add(item)
    row.status = status
    session.add(History(complaint_id=cid, actor_id=current.id, status=status))
    if status == "REOPENED":
        set_deadline(session, row, current, "Reopened after verification", True)
    notify(
        session, row.user_id, f"Complaint {cid} verification: {action}", "VERIFICATION"
    )
    audit(session, current, "complaint_verified", cid)
    return output(serialized(row), request)


@router.get("/complaints/{cid}/verifications")
def verifications(
    cid: int, request: Request, current=Depends(user), session=Depends(db)
):
    visible(cid, current, session)
    return output(
        [
            serialized(r)
            for r in session.scalars(
                select(Verification)
                .where(Verification.complaint_id == cid)
                .order_by(Verification.id)
            )
        ],
        request,
    )


@router.get("/admin/verifications/pending")
def pending(request: Request, current=Depends(admin), session=Depends(db)):
    return output(
        [
            serialized(r)
            for r in session.scalars(
                select(Complaint)
                .where(Complaint.status == "AWAITING_VERIFICATION")
                .limit(100)
            )
        ],
        request,
    )
