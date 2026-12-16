from app.services.workflow import TRANSITIONS
import json
from pathlib import Path
import yaml
from app.main import app
from app.database.session import engine
from sqlalchemy import inspect, text

root = Path("..")
p = root / "shared/contracts"
p.mkdir(parents=True, exist_ok=True)
schema = app.openapi()
(p / "openapi.yaml").write_text(
    yaml.safe_dump(schema, allow_unicode=True), encoding="utf-8"
)
(p / "api_endpoints.json").write_text(
    json.dumps(schema["paths"], indent=2), encoding="utf-8"
)
(p / "request_response_schema.json").write_text(
    json.dumps(schema["components"]["schemas"], indent=2), encoding="utf-8"
)
(p / "error_codes.json").write_text(
    json.dumps(
        [
            "VALIDATION_ERROR",
            "CONFLICT",
            "DATABASE_UNAVAILABLE",
            "INTERNAL_ERROR",
            "RATE_LIMITED",
            "INVALID_LANGUAGE",
            "REQUEST_TOO_LARGE",
            "HTTP_400",
            "HTTP_401",
            "HTTP_403",
            "HTTP_404",
            "HTTP_409",
            "HTTP_413",
            "HTTP_415",
        ],
        indent=2,
    )
)
c = root / "shared/constants"
c.mkdir(exist_ok=True)

for name, data in [
    ("roles", ["STUDENT", "FACULTY", "DEPARTMENT_STAFF", "ADMIN"]),
    ("complaint_status", {k: sorted(v) for k, v in TRANSITIONS.items()}),
    ("priority_levels", ["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
]:
    (c / (name + ".json")).write_text(json.dumps(data, indent=2))
Path("database").mkdir(exist_ok=True)
with engine.connect() as connection:
    tables = inspect(connection).get_table_names()
    sql = [
        "-- Generated from migrated MySQL database. Prefer alembic upgrade head.",
        "SET NAMES utf8mb4;",
    ]
    for table in tables:
        if table == "alembic_version":
            continue
        sql.append(
            connection.execute(text("SHOW CREATE TABLE `" + table + "`")).first()[1]
            + ";"
        )
    Path("database/schema.sql").write_text("\n\n".join(sql), encoding="utf-8")
print("Exported", len(schema["paths"]), "API paths and", len(tables) - 1, "tables")
