import logging
import time
from uuid import uuid4
from collections import OrderedDict, deque
from threading import Lock
from fastapi import FastAPI, Depends, Request, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, OperationalError
from app.core.config import settings
from app.database.session import db
from app.api.dependencies import output
from app.api.v1 import (
    auth,
    complaints,
    campus,
    lost_found,
    uploads,
    chatbot,
    analytics,
    upgrade,
    recurrence,
)
from app.jobs.scheduler import background_scheduler_lifespan

app = FastAPI(title="CampusOne AI", version="1.1.0", lifespan=background_scheduler_lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=[
        "Authorization",
        "Content-Type",
        "Idempotency-Key",
        "Accept-Language",
    ],
    expose_headers=["X-Request-ID"],
)
buckets = OrderedDict()
lock = Lock()


def error(request, status, code, message):
    return JSONResponse(
        {
            "success": False,
            "message": message,
            "error": {"code": code, "details": []},
            "request_id": getattr(request.state, "request_id", str(uuid4())),
        },
        status_code=status,
    )


@app.middleware("http")
async def safeguards(request: Request, call_next):
    request.state.request_id = str(uuid4())
    language = request.headers.get("accept-language", "en").split(",")[0].split("-")[0]
    if language not in {"en", "hi", "gu", "*"}:
        return error(
            request, 400, "INVALID_LANGUAGE", "Supported languages: en, hi, gu"
        )
    path = request.url.path
    group = (
        "auth"
        if path.endswith(("/login", "/register"))
        else "ai"
        if "/chat/" in path
        else "general"
    )
    limit = (
        min(15, settings.rate_limit_per_minute)
        if group == "auth"
        else settings.rate_limit_per_minute
    )
    key = (request.client.host if request.client else "unknown", group)
    with lock:
        stamp = time.monotonic()
        bucket = buckets.setdefault(key, deque())
        buckets.move_to_end(key)
        while bucket and bucket[0] < stamp - 60:
            bucket.popleft()
        if len(bucket) >= limit:
            return error(request, 429, "RATE_LIMITED", "Too many requests")
        bucket.append(stamp)
        while len(buckets) > 10000:
            buckets.popitem(last=False)
    if request.method in {"POST", "PATCH", "PUT"}:
        max_size = (settings.max_upload_size_mb + 1) * 1024 * 1024
        data = bytearray()
        async for chunk in request.stream():
            data.extend(chunk)
            if len(data) > max_size:
                return error(request, 413, "REQUEST_TOO_LARGE", "Request too large")
        request._body = bytes(data)
    response = await call_next(request)
    response.headers["X-Request-ID"] = request.state.request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(StarletteHTTPException)
async def http_error(request, exc):
    return error(request, exc.status_code, f"HTTP_{exc.status_code}", str(exc.detail))


@app.exception_handler(RequestValidationError)
async def validation(request, exc):
    return error(request, 422, "VALIDATION_ERROR", "Validation failed")


@app.exception_handler(IntegrityError)
async def conflict(request, exc):
    return error(request, 409, "CONFLICT", "Duplicate record or invalid relationship")


@app.exception_handler(OperationalError)
async def unavailable(request, exc):
    return error(
        request, 503, "DATABASE_UNAVAILABLE", "Database temporarily unavailable"
    )


@app.exception_handler(Exception)
async def unexpected(request, exc):
    logging.getLogger("campusone").error(
        "request_failed request_id=%s type=%s",
        request.state.request_id,
        type(exc).__name__,
    )
    return error(request, 500, "INTERNAL_ERROR", "Internal error")


@app.get("/api/v1/health")
def health(request: Request):
    return output({"status": "alive"}, request)


@app.get("/api/v1/health/ready")
def ready(request: Request, session=Depends(db)):
    session.execute(text("SELECT 1"))
    return output({"database": "ready"}, request)


for module in [
    auth,
    complaints,
    campus,
    lost_found,
    uploads,
    chatbot,
    analytics,
    upgrade,
    recurrence,
]:
    app.include_router(module.router, prefix="/api/v1")
