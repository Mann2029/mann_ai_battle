from io import BytesIO
from uuid import uuid4
from PIL import Image


def ok(response, status=200):
    assert response.status_code == status, response.text
    return response.json()["data"]


def test_auth(client):
    name = "user" + uuid4().hex[:12]
    body = {
        "username": name,
        "email": name + "@example.com",
        "password": "Test-password-123",
    }
    ok(client.post("/api/v1/auth/register", json=body), 201)
    assert client.post("/api/v1/auth/register", json=body).status_code == 409
    assert (
        client.post(
            "/api/v1/auth/login", json={"identity": name, "password": "bad"}
        ).status_code
        == 401
    )
    token = ok(
        client.post(
            "/api/v1/auth/login", json={"identity": name, "password": body["password"]}
        )
    )
    h = {"Authorization": "Bearer " + token["access_token"]}
    assert "password_hash" not in ok(client.get("/api/v1/auth/me", headers=h))
    rotated = ok(
        client.post(
            "/api/v1/auth/refresh", json={"refresh_token": token["refresh_token"]}
        )
    )
    assert (
        client.post(
            "/api/v1/auth/refresh", json={"refresh_token": token["refresh_token"]}
        ).status_code
        == 401
    )
    ok(
        client.post(
            "/api/v1/auth/logout", json={"refresh_token": rotated["refresh_token"]}
        )
    )
    assert (
        client.post(
            "/api/v1/auth/refresh", json={"refresh_token": rotated["refresh_token"]}
        ).status_code
        == 401
    )
    ok(
        client.post(
            "/api/v1/auth/change-password",
            headers=h,
            json={
                "current_password": body["password"],
                "new_password": "Changed-password-123",
            },
        )
    )
    assert client.get("/api/v1/auth/me", headers=h).status_code == 401


def test_complaint_workflow(client, accounts):
    s, a, t, o = [
        accounts[r]["headers"]
        for r in ["STUDENT", "ADMIN", "DEPARTMENT_STAFF", "OTHER"]
    ]
    dept = ok(
        client.post(
            "/api/v1/departments",
            headers=a,
            json={"name": "Maintenance " + uuid4().hex[:8]},
        ),
        201,
    )["id"]
    ok(
        client.post(
            f"/api/v1/departments/{dept}/members",
            headers=a,
            json={"user_id": accounts["DEPARTMENT_STAFF"]["id"]},
        )
    )
    body = {
        "title": "Water leak",
        "description": "પાણી લીક થાય છે। पानी की समस्या",
        "location": "Lab A",
    }
    headers = {**s, "Idempotency-Key": uuid4().hex}
    row = ok(client.post("/api/v1/complaints", headers=headers, json=body), 201)
    cid = row["id"]
    assert row["analysis"]["source"] == "fallback"
    assert (
        ok(client.post("/api/v1/complaints", headers=headers, json=body), 201)["id"]
        == cid
    )
    assert (
        client.post(
            "/api/v1/complaints", headers=headers, json={**body, "title": "Different"}
        ).status_code
        == 409
    )
    assert client.get(f"/api/v1/complaints/{cid}", headers=o).status_code == 404
    assert client.get(f"/api/v1/complaints/{cid}", headers=t).status_code == 404
    assert (
        client.patch(
            f"/api/v1/complaints/{cid}/status", headers=s, json={"status": "CLOSED"}
        ).status_code
        == 409
    )
    ok(
        client.patch(
            f"/api/v1/complaints/{cid}/status",
            headers=a,
            json={"status": "UNDER_REVIEW"},
        )
    )
    ok(
        client.post(
            f"/api/v1/complaints/{cid}/assign", headers=a, json={"department_id": dept}
        )
    )
    for status in ["ASSIGNED", "IN_PROGRESS", "RESOLVED"]:
        ok(
            client.patch(
                f"/api/v1/complaints/{cid}/status", headers=t, json={"status": status}
            )
        )
    ok(
        client.post(
            f"/api/v1/complaints/{cid}/comments", headers=t, json={"text": "Fixed"}
        ),
        201,
    )
    ok(
        client.post(
            f"/api/v1/complaints/{cid}/feedback",
            headers=s,
            json={"text": "Thanks", "rating": 5},
        ),
        201,
    )
    ok(
        client.patch(
            f"/api/v1/complaints/{cid}/status", headers=s, json={"status": "CLOSED"}
        )
    )
    assert len(ok(client.get(f"/api/v1/complaints/{cid}/history", headers=s))) == 6
    assert (
        ok(client.get(f"/api/v1/complaints/{cid}", headers=s))["description"]
        == body["description"]
    )
    assert client.get("/api/v1/analytics/overview", headers=s).status_code == 403
    assert (
        ok(client.get("/api/v1/analytics/overview", headers=a))["total_complaints"] >= 1
    )
    ok(client.get("/api/v1/analytics/complaints", headers=a))
    ok(client.get("/api/v1/analytics/departments", headers=a))
    img = BytesIO()
    Image.new("RGB", (40, 40), "blue").save(img, "PNG")
    file = ok(
        client.post(
            f"/api/v1/complaints/{cid}/attachments",
            headers=s,
            files={"file": ("../../x.png", img.getvalue(), "image/png")},
        ),
        201,
    )
    assert (
        client.get("/api/v1/attachments/" + str(file["id"]), headers=o).status_code
        == 404
    )
    assert (
        client.get("/api/v1/attachments/" + str(file["id"]), headers=s).headers[
            "content-type"
        ]
        == "image/jpeg"
    )
    assert (
        client.post(
            f"/api/v1/complaints/{cid}/attachments",
            headers=s,
            files={"file": ("x.jpg", b"MZ executable", "image/jpeg")},
        ).status_code
        == 415
    )
    assert client.get("/api/v1/complaints?page_size=101", headers=s).status_code == 422
    assert (
        client.get("/api/v1/complaints?status=%27%20OR%201=1", headers=s).json()["data"]
        == []
    )


def test_lost_found(client, accounts):
    s, o, a = [accounts[r]["headers"] for r in ["STUDENT", "OTHER", "ADMIN"]]
    body = {
        "kind": "LOST",
        "category": "Bag",
        "description": "Blue leather backpack",
        "color": "blue",
        "location": "Library",
        "occurred_at": "2026-12-15T10:00:00Z",
        "private_details": "secret tag 123",
    }
    lost = ok(client.post("/api/v1/lost-found", headers=s, json=body), 201)
    found = ok(
        client.post("/api/v1/lost-found", headers=o, json={**body, "kind": "FOUND"}),
        201,
    )
    assert "private_details" not in ok(
        client.get("/api/v1/lost-found/" + str(found["id"]), headers=s)
    )
    assert ok(
        client.get("/api/v1/lost-found/" + str(lost["id"]) + "/matches", headers=s)
    )
    claim = ok(
        client.post(
            "/api/v1/lost-found/" + str(found["id"]) + "/claim",
            headers=s,
            json={"evidence": "The private tag is 123"},
        ),
        201,
    )
    path = "/api/v1/lost-found/claims/" + str(claim["id"])
    assert client.post(path + "/return", headers=s).status_code == 409
    assert client.patch(path, headers=o, json={"status": "APPROVED"}).status_code == 403
    ok(client.patch(path, headers=a, json={"status": "APPROVED"}))
    assert ok(client.post(path + "/return", headers=s))["status"] == "RETURNED"


def test_campus_modules(client, accounts):
    s, f, a, o = [
        accounts[r]["headers"] for r in ["STUDENT", "FACULTY", "ADMIN", "OTHER"]
    ]
    location = ok(
        client.post(
            "/api/v1/campus/locations",
            headers=a,
            json={
                "name": "Room " + uuid4().hex[:8],
                "kind": "CLASSROOM",
                "building": "A",
                "verified": True,
            },
        ),
        201,
    )
    schedule = {
        "subject": "Physics",
        "semester": 1,
        "faculty_id": accounts["FACULTY"]["id"],
        "location_id": location["id"],
        "day": 2,
        "start_time": "10:00:00",
        "end_time": "11:00:00",
    }
    # isolate cohort from earlier test runs
    with __import__(
        "app.database.session", fromlist=["Session"]
    ).Session.begin() as session:
        from sqlalchemy import delete
        from app.models import Timetable

        session.execute(delete(Timetable))
    ok(client.post("/api/v1/timetable", headers=a, json=schedule), 201)
    assert client.post("/api/v1/timetable", headers=a, json=schedule).status_code == 409
    assert ok(client.get("/api/v1/timetable", headers=s))
    ok(client.get("/api/v1/timetable/upcoming", headers=s))
    resource = {
        "title": "Physics notes",
        "description": "Lecture notes",
        "subject": "Physics",
        "semester": 1,
    }
    assert client.post("/api/v1/resources", headers=s, json=resource).status_code == 403
    rid = ok(client.post("/api/v1/resources", headers=f, json=resource), 201)["id"]
    uploaded = ok(
        client.post(
            f"/api/v1/resources/{rid}/attachments",
            headers=f,
            files={"file": ("note.pdf", b"%PDF-1.4\n%%EOF", "application/pdf")},
        ),
        201,
    )
    assert (
        client.get("/api/v1/attachments/" + str(uploaded["id"]), headers=s).status_code
        == 200
    )
    ok(
        client.patch(
            "/api/v1/users/me",
            headers=s,
            json={"display_name": "વિદ્યાર્થી", "semester": 1, "language": "gu"},
        )
    )
    sid = ok(client.post("/api/v1/chat/sessions", headers=s), 201)["id"]
    answer = ok(
        client.post(
            f"/api/v1/chat/sessions/{sid}/messages",
            headers=s,
            json={"text": "Where is class?", "language": "gu"},
        )
    )
    assert answer["source"] == "fallback"
    assert (
        client.get(f"/api/v1/chat/sessions/{sid}/messages", headers=o).status_code
        == 404
    )
    ok(
        client.post(
            "/api/v1/notifications/announcements",
            headers=a,
            json={"message": "Campus notice"},
        )
    )
    notifications = ok(client.get("/api/v1/notifications", headers=s))
    assert notifications
    nid = notifications[0]["id"]
    assert (
        client.patch(f"/api/v1/notifications/{nid}/read", headers=o).status_code == 404
    )
    ok(client.patch(f"/api/v1/notifications/{nid}/read", headers=s))
    contact = ok(
        client.post(
            "/api/v1/emergency/contacts",
            headers=a,
            json={
                "name": "Unverified test",
                "phone": "000",
                "location": "Test",
                "verified": False,
            },
        ),
        201,
    )
    assert contact["id"] not in [
        r["id"] for r in ok(client.get("/api/v1/emergency/contacts"))
    ]
    ok(client.get("/api/v1/audit-logs", headers=a))
    ok(client.get("/api/v1/health/ready"))
    assert (
        client.get(
            "/api/v1/users/me", headers={"Authorization": "Bearer forged"}
        ).status_code
        == 401
    )
    assert (
        client.get("/api/v1/health", headers={"Accept-Language": "fr"}).status_code
        == 400
    )
