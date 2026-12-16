import sys
from sqlalchemy import text
from app.database.session import engine
from app.core.config import settings

with engine.connect() as connection:
    print("MySQL:", connection.scalar(text("SELECT VERSION()")))
    print(
        "Migration:", connection.scalar(text("SELECT version_num FROM alembic_version"))
    )
print("Python:", sys.version.split()[0])
print("AI configured:", bool(settings.gemini_api_key), "model:", settings.gemini_model)
