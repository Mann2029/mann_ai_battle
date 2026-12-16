from datetime import timedelta
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer
from sqlalchemy import select, or_, func
from jwt import InvalidTokenError
from app.database.session import db
from app.models import User, Refresh, Complaint, Member, Notification, Audit, now
from app.core.security import access, decode_claims, digest, refresh

bearer = HTTPBearer(auto_error=False)


def user(token=Depends(bearer), session=Depends(db)):
    if not token:
        raise HTTPException(401, "Authentication required")
    try:
        claims = decode_claims(token.credentials)
    except (InvalidTokenError, ValueError, KeyError):
        raise HTTPException(401, "Invalid credentials") from None
    current = session.get(User, int(claims["sub"]))
    if (
        not current
        or not current.active
        or claims.get("ver", 0) != current.token_version
    ):
        raise HTTPException(401, "Invalid credentials")
    return current


def roles(*accepted):
    def check(current=Depends(user)):
        if current.role not in accepted:
            raise HTTPException(403, "Role not permitted")
        return current

    return check


admin = roles("ADMIN")
faculty = roles("ADMIN", "FACULTY")


def tokens(current, session):
    value = refresh()
    session.add(
        Refresh(
            digest=digest(value), user_id=current.id, expires=now() + timedelta(days=7)
        )
    )
    return {
        "access_token": access(current.id, current.token_version),
        "refresh_token": value,
        "token_type": "bearer",
        "expires_in": 900,
    }


def complaint_query(current):
    q = select(Complaint)
    if current.role == "ADMIN":
        return q
    if current.role == "DEPARTMENT_STAFF":
        return q.where(
            or_(
                Complaint.user_id == current.id,
                Complaint.department_id.in_(
                    select(Member.department_id).where(Member.user_id == current.id)
                ),
            )
        )
    return q.where(Complaint.user_id == current.id)


def visible(cid, current, session, locked=False):
    q = complaint_query(current).where(Complaint.id == cid)
    if locked:
        q = q.with_for_update()
    row = session.scalar(q)
    if not row:
        raise HTTPException(404, "Complaint not found")
    return row


def can_manage(row, current, session):
    return current.role == "ADMIN" or (
        current.role == "DEPARTMENT_STAFF"
        and session.get(Member, (row.department_id, current.id)) is not None
    )


def serialized(row, exclude=()):
    hidden = {
        "password_hash",
        "digest",
        "token_version",
        "private_details",
        "filename",
        *exclude,
    }
    return {
        c.name: getattr(row, c.name)
        for c in row.__table__.columns
        if c.name not in hidden
    }


def output(data, request):
    return {
        "success": True,
        "message": "OK",
        "data": data,
        "request_id": request.state.request_id,
    }


def paginate(q, session, request, page=1, page_size=20):
    total = session.scalar(
        select(func.count()).select_from(q.order_by(None).subquery())
    )
    result = output(
        [
            serialized(r)
            for r in session.scalars(q.offset((page - 1) * page_size).limit(page_size))
        ],
        request,
    )
    result["pagination"] = {
        "page": page,
        "page_size": page_size,
        "total": total,
        "total_pages": (total + page_size - 1) // page_size,
    }
    return result


def notify(session, uid, message, kind):
    session.add(Notification(user_id=uid, message=message, kind=kind))


def audit(session, current, action, target):
    session.add(Audit(actor_id=current.id, action=action, target=str(target)))


def get_or_404(session, model, key):
    row = session.get(model, key)
    if not row:
        raise HTTPException(404, "Record not found")
    return row
