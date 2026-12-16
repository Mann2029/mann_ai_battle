from pathlib import Path
import secrets
import json
from sqlalchemy import select
from app.database.session import Session
from app.models import User, Department, Profile
from app.core.security import hasher

with Session.begin() as session:
    for name in [
        "Electrical",
        "Maintenance",
        "Housekeeping",
        "IT",
        "Laboratory",
        "Security",
        "Student Services",
    ]:
        if not session.scalar(select(Department).where(Department.name == name)):
            session.add(Department(name=name))
    credentials = {}
    for name, role in [
        ("demo_admin", "ADMIN"),
        ("demo_student", "STUDENT"),
        ("demo_faculty", "FACULTY"),
        ("demo_staff", "DEPARTMENT_STAFF"),
    ]:
        if session.scalar(select(User).where(User.username == name)):
            continue
        password = secrets.token_urlsafe(20)
        row = User(
            username=name,
            email=name + "@example.com",
            role=role,
            password_hash=hasher.hash(password),
        )
        session.add(row)
        session.flush()
        session.add(Profile(user_id=row.id, semester=1))
        credentials[name] = password
    if credentials:
        Path(".runtime").mkdir(exist_ok=True)
        Path(".runtime/demo_accounts.json").write_text(
            json.dumps(credentials, indent=2)
        )
print(
    "Departments and demo accounts ready. Passwords: .runtime/demo_accounts.json (private)."
)
