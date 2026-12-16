import hashlib
import secrets
from datetime import datetime, timedelta, timezone
import jwt
from argon2 import PasswordHasher
from app.core.config import settings

hasher = PasswordHasher()
DUMMY_HASH = hasher.hash(secrets.token_urlsafe(30))


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def access(uid, version=0):
    return jwt.encode(
        {
            "sub": str(uid),
            "ver": version,
            "iss": "campusone-api",
            "aud": "campusone-web",
            "iat": datetime.now(timezone.utc),
            "exp": datetime.now(timezone.utc) + timedelta(minutes=15),
        },
        settings.jwt_secret_key,
        algorithm="HS256",
    )


def decode_claims(token):
    return jwt.decode(
        token,
        settings.jwt_secret_key,
        algorithms=["HS256"],
        issuer="campusone-api",
        audience="campusone-web",
        options={"require": ["exp", "sub", "iss", "aud", "iat"]},
    )


def decode(token):
    return int(decode_claims(token)["sub"])


def refresh():
    return secrets.token_urlsafe(48)
