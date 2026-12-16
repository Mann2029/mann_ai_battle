import getpass
from sqlalchemy import select
from app.database.session import Session
from app.models import User
from app.core.security import hasher
from app.schemas import Register

body = Register(
    username=input("Username: "),
    email=input("Email: "),
    password=getpass.getpass("Password (12+ characters): "),
)
with Session.begin() as session:
    if session.scalar(select(User).where(User.username == body.username)):
        raise SystemExit("Account already exists")
    session.add(
        User(
            username=body.username,
            email=str(body.email).lower(),
            password_hash=hasher.hash(body.password),
            role="ADMIN",
        )
    )
print("Administrator created")
