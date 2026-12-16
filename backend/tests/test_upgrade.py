from uuid import uuid4
from io import BytesIO
from PIL import Image
from app.database.session import Session
from app.models import Complaint, Location, History, now
from app.services.upgrade import process_escalations
from app.services.recurrence import detect
from datetime import timedelta


def good(r, code=200):
    assert r.status_code == code, r.text
    return r.json()["data"]


def test_qr_and_sla(client, accounts):
    a, s, o = [accounts[x]["headers"] for x in ["ADMIN", "STUDENT", "OTHER"]]
    name = "Room " + uuid4().hex[:8]
    lid = good(
        client.post(
            "/api/v1/campus/locations",
            headers=a,
            json={"name": name, "kind": "CLASSROOM", "building": "A", "verified": True},
        ),
        201,
    )["id"]
    assert (
        client.post(f"/api/v1/campus/locations/{lid}/qr", headers=s).status_code == 403
    )
    token = good(client.post(f"/api/v1/campus/locations/{lid}/qr", headers=a), 201)[
        "token"
    ]
    assert good(client.get("/api/v1/campus/locations/qr/" + token))["id"] == lid
    assert client.get("/api/v1/campus/locations/qr/invalid").status_code == 404
    body = {
        "title": "Water leak",
        "description": "Water is leaking from pipe",
        "location": name,
        "location_id": lid,
    }
    assert (
        client.post(
            "/api/v1/complaints",
            headers={**s, "Idempotency-Key": uuid4().hex},
            json={**body, "location_id": lid + 999},
        ).status_code
        == 422
    )
    row = good(
        client.post(
            "/api/v1/complaints",
            headers={**s, "Idempotency-Key": uuid4().hex},
            json=body,
        ),
        201,
    )
    assert row["deadline_at"] and row["original_deadline_at"]
    pid = good(client.get("/api/v1/admin/sla-policies", headers=a))[0]["id"]
    good(
        client.patch(
            f"/api/v1/admin/sla-policies/{pid}",
            headers=a,
            json={"resolution_minutes": 60, "escalation_interval_minutes": 30},
        )
    )
    assert (
        good(client.get("/api/v1/complaints/" + str(row["id"]), headers=s))[
            "original_deadline_at"
        ][:16]
        == row["original_deadline_at"][:16]
    )
    assert (
        client.post(
            f"/api/v1/complaints/{row['id']}/deadline-extension",
            headers=s,
            json={"minutes": 60, "reason": "Need spare parts"},
        ).status_code
        == 403
    )
    extended = good(
        client.post(
            f"/api/v1/complaints/{row['id']}/deadline-extension",
            headers=a,
            json={"minutes": 60, "reason": "Need spare parts"},
        )
    )
    assert (
        extended["deadline_at"] != row["deadline_at"]
        and extended["original_deadline_at"][:16] == row["original_deadline_at"][:16]
    )
    good(
        client.patch(
            f"/api/v1/campus/locations/{lid}/qr", headers=a, json={"active": False}
        )
    )
    assert client.get("/api/v1/campus/locations/qr/" + token).status_code == 404
    new = good(
        client.patch(
            f"/api/v1/campus/locations/{lid}/qr", headers=a, json={"active": True}
        )
    )["token"]
    assert (
        new != token
        and good(client.get("/api/v1/campus/locations/qr/" + new))["id"] == lid
    )
    assert row["id"] > 0


def test_escalation_and_verification(client, accounts):
    a, s, o = [accounts[x]["headers"] for x in ["ADMIN", "STUDENT", "OTHER"]]
    cid = good(
        client.post(
            "/api/v1/complaints",
            headers={**s, "Idempotency-Key": uuid4().hex},
            json={
                "title": "Broken lamp",
                "description": "Lamp broken in class",
                "location": "A",
            },
        ),
        201,
    )["id"]
    with Session.begin() as session:
        row = session.get(Complaint, cid)
        row.deadline_at = now() - timedelta(minutes=1)
    with Session.begin() as session:
        assert process_escalations(session) >= 1
    with Session.begin() as session:
        process_escalations(session)
    assert (
        len(good(client.get(f"/api/v1/complaints/{cid}/escalations", headers=s))) == 1
    )
    for status in ["UNDER_REVIEW"]:
        good(
            client.patch(
                f"/api/v1/complaints/{cid}/status", headers=a, json={"status": status}
            )
        )
    dept = good(
        client.post(
            "/api/v1/departments",
            headers=a,
            json={"name": "Repairs " + uuid4().hex[:6]},
        ),
        201,
    )["id"]
    good(
        client.post(
            f"/api/v1/complaints/{cid}/assign", headers=a, json={"department_id": dept}
        )
    )
    for status in ["ASSIGNED", "IN_PROGRESS"]:
        good(
            client.patch(
                f"/api/v1/complaints/{cid}/status", headers=a, json={"status": status}
            )
        )
    assert (
        client.post(
            f"/api/v1/complaints/{cid}/verification",
            headers=o,
            json={"action": "CONFIRM", "reason": "Looks repaired"},
        ).status_code
        == 404
    )
    img = BytesIO()
    Image.new("RGB", (10, 10)).save(img, "PNG")
    files = {"file": ("repair.png", img.getvalue(), "image/png")}
    assert (
        client.post(
            f"/api/v1/complaints/{cid}/repair-evidence",
            headers=o,
            files=files,
            data={
                "description": "Replaced lamp",
                "resolution_notes": "Lamp tested now",
            },
        ).status_code
        == 404
    )
    good(
        client.post(
            f"/api/v1/complaints/{cid}/repair-evidence",
            headers=a,
            files=files,
            data={
                "description": "Replaced lamp",
                "resolution_notes": "Lamp tested now",
            },
        ),
        201,
    )
    assert (
        client.post(
            f"/api/v1/complaints/{cid}/repair-evidence",
            headers=a,
            files={"file": ("bad.png", b"MZ", "image/png")},
            data={
                "description": "Replaced lamp",
                "resolution_notes": "Lamp tested now",
            },
        ).status_code
        == 415
    )
    good(
        client.patch(
            f"/api/v1/complaints/{cid}/status",
            headers=a,
            json={"status": "AWAITING_VERIFICATION"},
        )
    )
    assert (
        client.post(
            f"/api/v1/complaints/{cid}/verification",
            headers=a,
            json={"action": "CONFIRM", "reason": "Looks repaired"},
        ).status_code
        == 403
    )
    good(
        client.post(
            f"/api/v1/complaints/{cid}/verification",
            headers=s,
            json={"action": "REJECT", "reason": "Lamp still flickers"},
        )
    )
    assert (
        good(client.get(f"/api/v1/complaints/{cid}", headers=s))["status"] == "REOPENED"
    )
    good(
        client.patch(
            f"/api/v1/complaints/{cid}/status",
            headers=a,
            json={"status": "UNDER_REVIEW"},
        )
    )
    assert good(client.get(f"/api/v1/complaints/{cid}/deadline-history", headers=a))


def test_recurrence(client, accounts, monkeypatch):
    a, s = [accounts[x]["headers"] for x in ["ADMIN", "STUDENT"]]
    name = "Lab " + uuid4().hex[:8]
    lid = good(
        client.post(
            "/api/v1/campus/locations",
            headers=a,
            json={"name": name, "kind": "LAB", "building": "B", "verified": True},
        ),
        201,
    )["id"]
    monkeypatch.setattr("app.services.recurrence.generate", lambda *x, **k: None)
    for i in range(3):
        body = {
            "title": "Projector issue",
            "description": [
                "Projector lens cracked in laboratory",
                "Ceiling projector power cable failed",
                "Display unit overheats near projector",
            ][i],
            "location": name,
            "location_id": lid,
            "equipment_identifier": "P-101",
        }
        good(
            client.post(
                "/api/v1/complaints",
                headers={**s, "Idempotency-Key": uuid4().hex},
                json=body,
            ),
            201,
        )
    with Session.begin() as session:
        assert detect(session) >= 1
    groups = good(client.get("/api/v1/analytics/recurring-issues", headers=a))
    assert any(g["location_id"] == lid for g in groups)
    assert (
        client.get("/api/v1/analytics/recurring-issues", headers=s).status_code == 403
    )
    recs = good(client.get("/api/v1/analytics/maintenance-recommendations", headers=a))
    assert any(r["recommendation_source"] == "deterministic" for r in recs)


def test_migration_preserved_existing_rows():
    from app.database.session import Session
    from app.models import User, Complaint
    from sqlalchemy import select, func

    with Session.begin() as session:
        assert session.scalar(select(func.count(User.id))) > 0
        assert session.scalar(select(func.count(Complaint.id))) > 0
