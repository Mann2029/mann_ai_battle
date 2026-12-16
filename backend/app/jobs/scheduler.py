import asyncio
import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.database.session import Session
from app.services.upgrade import process_escalations
from app.services.recurrence import detect

logger = logging.getLogger("campusone.scheduler")


async def _run_loop(name: str, interval_seconds: int, fn) -> None:
    while True:
        try:
            def _execute():
                with Session.begin() as session:
                    return fn(session)

            count = await asyncio.to_thread(_execute)
            logger.info("Background job %s completed (processed=%s)", name, count)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Background job %s failed", name)
        await asyncio.sleep(interval_seconds)


@asynccontextmanager
async def background_scheduler_lifespan(app: FastAPI):
    enabled = os.getenv("ENABLE_BACKGROUND_SCHEDULER", "true").lower() == "true"
    esc_interval = max(30, int(os.getenv("ESCALATION_JOB_INTERVAL_SECONDS", "300")))
    rec_interval = max(60, int(os.getenv("RECURRENCE_JOB_INTERVAL_SECONDS", "900")))
    tasks: list[asyncio.Task] = []
    if enabled:
        tasks.append(asyncio.create_task(_run_loop("escalation_job", esc_interval, process_escalations)))
        tasks.append(asyncio.create_task(_run_loop("recurrence_analysis_job", rec_interval, detect)))
        logger.info("Background scheduler started (escalation=%ss, recurrence=%ss)", esc_interval, rec_interval)
    try:
        yield
    finally:
        for task in tasks:
            task.cancel()
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)
