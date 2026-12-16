from fastapi import APIRouter, Depends, Request, HTTPException
from sqlalchemy import select, or_, update
from argon2.exceptions import VerificationError, InvalidHashError
from app.database.session import db
from app.models import User, Refresh, Profile, now
from app.schemas import Register, Login, Token
from app.schemas.campus import ProfileInput, PasswordInput, RoleInput
from app.core.security import hasher, DUMMY_HASH, digest
from app.api.dependencies import (
    user,
    admin,
    tokens,
    output,
    serialized,
    audit,
    get_or_404,
)

router = APIRouter()


@router.post("/auth/register", status_code=201)
def register(body: Register, request: Request, session=Depends(db)):
    row = User(
        username=body.username,
        email=str(body.email).lower(),
        password_hash=hasher.hash(body.password),
    )
    session.add(row)
    session.flush()
    session.add(Profile(user_id=row.id))
    return output({"id": row.id}, request)


@router.post("/auth/login")
def login(body: Login, request: Request, session=Depends(db)):
    row = session.scalar(
        select(User).where(
            or_(User.email == body.identity.lower(), User.username == body.identity)
        )
    )
    try:
        hasher.verify(row.password_hash if row else DUMMY_HASH, body.password)
    except (VerificationError, InvalidHashError):
        raise HTTPException(401, "Invalid credentials") from None
    if not row or not row.active:
        raise HTTPException(401, "Invalid credentials")
    return output(tokens(row, session), request)


@router.post("/auth/refresh")
def rotate(body: Token, request: Request, session=Depends(db)):
    row = session.scalar(
        select(Refresh)
        .where(Refresh.digest == digest(body.refresh_token))
        .with_for_update()
    )
    if not row or row.revoked or row.expires < now():
        raise HTTPException(401, "Invalid refresh token")
    current = get_or_404(session, User, row.user_id)
    if not current.active:
        raise HTTPException(401, "Inactive account")
    row.revoked = True
    return output(tokens(current, session), request)


@router.post("/auth/logout")
def logout(body: Token, request: Request, session=Depends(db)):
    row = session.scalar(
        select(Refresh)
        .where(Refresh.digest == digest(body.refresh_token))
        .with_for_update()
    )
    if row:
        row.revoked = True
    return output({}, request)


@router.get("/auth/me")
@router.get("/users/me")
def me(request: Request, current=Depends(user), session=Depends(db)):
    data = serialized(current)
    profile = session.get(Profile, current.id)
    data["profile"] = serialized(profile) if profile else None
    return output(data, request)


@router.patch("/users/me")
def profile(
    body: ProfileInput, request: Request, current=Depends(user), session=Depends(db)
):
    row = session.get(Profile, current.id)
    if not row:
        row = Profile(user_id=current.id)
        session.add(row)
    row.display_name = body.display_name
    row.semester = body.semester
    current.language = body.language
    return output(body.model_dump(), request)


def revoke(current, session):
    current.token_version += 1
    session.execute(
        update(Refresh).where(Refresh.user_id == current.id).values(revoked=True)
    )


@router.post("/auth/change-password")
def password(
    body: PasswordInput, request: Request, current=Depends(user), session=Depends(db)
):
    try:
        hasher.verify(current.password_hash, body.current_password)
    except VerificationError:
        raise HTTPException(401, "Invalid credentials") from None
    current.password_hash = hasher.hash(body.new_password)
    revoke(current, session)
    audit(session, current, "password_changed", current.id)
    return output({"reauthenticate": True}, request)


@router.delete("/users/me")
def deactivate(request: Request, current=Depends(user), session=Depends(db)):
    current.active = False
    revoke(current, session)
    audit(session, current, "account_deactivated", current.id)
    return output({}, request)


@router.patch("/users/{uid}/role")
def role(
    uid: int,
    body: RoleInput,
    request: Request,
    current=Depends(admin),
    session=Depends(db),
):
    target = get_or_404(session, User, uid)
    if uid == current.id:
        raise HTTPException(409, "Cannot change own administrator role")
    target.role = body.role
    revoke(target, session)
    audit(session, current, "role_changed", uid)
    return output(serialized(target), request)
