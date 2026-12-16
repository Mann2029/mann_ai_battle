from datetime import datetime, timedelta, timezone
from pathlib import Path
from sqlalchemy import select
from app.database.session import Session
from app.models import (
    Attachment,
    Complaint,
    Department,
    Emergency,
    History,
    Item,
    Location,
    Notification,
    Resource,
    Timetable,
    User,
)
from app.services.recurrence import detect
from app.services.upgrade import set_deadline

now_utc = datetime.now(timezone.utc)

with Session.begin() as session:
    student = session.scalar(select(User).where(User.username == "demo_student"))
    faculty = session.scalar(select(User).where(User.username == "demo_faculty"))
    staff = session.scalar(select(User).where(User.username == "demo_staff"))
    admin = session.scalar(select(User).where(User.username == "demo_admin"))

    if not (student and faculty and staff and admin):
        raise RuntimeError("Run python -m scripts.seed_database first.")

    depts = {d.name: d for d in session.scalars(select(Department)).all()}
    elec = depts.get("Electrical")
    maint = depts.get("Maintenance")
    it = depts.get("IT")

    loc_specs = [
        ("Lab 204", "LAB", "Science Block", "Computing & Physics Laboratory on 2nd floor", True),
        ("Room 101", "CLASSROOM", "Academic Block", "Main first-year lecture hall", True),
        ("North Reading Hall", "BUILDING", "Central Library", "Quiet study wing and digital archive", True),
        ("Help Desk", "SERVICE", "Administration Hub", "Student & facility support counter", True),
    ]
    locs = {}
    for name, kind, building, desc, verified in loc_specs:
        row = session.scalar(select(Location).where(Location.name == name))
        if not row:
            row = Location(name=name, kind=kind, building=building, description=desc, verified=verified)
            session.add(row)
            session.flush()
        locs[name] = row

    emerg_specs = [
        ("Campus Security Control", "+91-79-2630-1100", "Main Gate Security Booth", True),
        ("Campus Medical Center", "+91-79-2630-1102", "Health Wing · Ground Floor", True),
        ("Electrical & Fire Safety", "+91-79-2630-1108", "Maintenance Substation", True),
    ]
    for name, phone, loc, verified in emerg_specs:
        if not session.scalar(select(Emergency).where(Emergency.name == name)):
            session.add(Emergency(name=name, phone=phone, location=loc, verified=verified))

    if not session.scalar(select(Timetable).limit(1)):
        for day_idx, subj, start, end, loc_name in [
            (0, "Data Structures & Algorithms", "09:30:00", "10:30:00", "Room 101"),
            (1, "Computer Networks Lab", "11:00:00", "13:00:00", "Lab 204"),
            (2, "Database Management Systems", "10:30:00", "11:30:00", "Room 101"),
            (3, "Software Engineering", "14:00:00", "15:00:00", "Room 101"),
            (4, "AI & Machine Learning Lab", "09:30:00", "11:30:00", "Lab 204"),
        ]:
            session.add(
                Timetable(
                    subject=subj,
                    semester=1,
                    faculty_id=faculty.id,
                    location_id=locs[loc_name].id,
                    day=day_idx,
                    start_time=start,
                    end_time=end,
                )
            )

    if not session.scalar(select(Resource).limit(1)):
        r1 = Resource(
            user_id=faculty.id,
            title="DBMS Normalization & Indexing Notes",
            description="Complete lecture slides covering 1NF through BCNF and B-Tree indexes.",
            subject="Database Management Systems",
            semester=1,
        )
        r2 = Resource(
            user_id=faculty.id,
            title="Lab 204 Safety & Equipment Guide",
            description="Standard operating checklist for laboratory workstations.",
            subject="Computer Networks Lab",
            semester=1,
        )
        session.add_all([r1, r2])
        session.flush()
        Path("uploads").mkdir(exist_ok=True)
        pdf_bytes = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
        for r in (r1, r2):
            fname = f"demo-resource-{r.id}.pdf"
            Path("uploads", fname).write_bytes(pdf_bytes)
            session.add(Attachment(user_id=faculty.id, resource_id=r.id, filename=fname, mime="application/pdf", size=len(pdf_bytes), purpose="ORIGINAL"))

    demo_complaints = [
        ("demo-cmp-1", "Lab 204 AC unit leaking water", "Water is dripping from the ceiling AC unit onto row 3 desks.", "Lab 204", locs["Lab 204"].id, "AC-LAB204-01", "IN_PROGRESS", maint.id if maint else None, "Maintenance", "HIGH"),
        ("demo-cmp-2", "Lab 204 AC cooling failure", "Air conditioning is blowing warm air during afternoon lab.", "Lab 204", locs["Lab 204"].id, "AC-LAB204-01", "ASSIGNED", maint.id if maint else None, "Maintenance", "HIGH"),
        ("demo-cmp-3", "Lab 204 AC compressor noise", "Loud vibration and rattling from the Lab 204 AC unit.", "Lab 204", locs["Lab 204"].id, "AC-LAB204-01", "RESOLVED", maint.id if maint else None, "Maintenance", "MEDIUM"),
        ("demo-cmp-4", "Projector HDMI port not working", "Room 101 podium HDMI cable shows no signal on the projector.", "Room 101", locs["Room 101"].id, "PROJ-R101-01", "AWAITING_VERIFICATION", it.id if it else None, "IT", "MEDIUM"),
        ("demo-cmp-5", "Corridor emergency light flickering", "North Reading Hall exit light flickers continuously.", "North Reading Hall", locs["North Reading Hall"].id, "LIGHT-LIB-04", "SUBMITTED", elec.id if elec else None, "Electrical", "LOW"),
    ]
    for ikey, title, desc, loc_text, loc_id, eq_id, status, dept_id, cat, prio in demo_complaints:
        if session.scalar(select(Complaint).where(Complaint.idempotency_key == ikey)):
            continue
        c = Complaint(
            user_id=student.id,
            title=title,
            description=desc,
            location=loc_text,
            location_id=loc_id,
            equipment_identifier=eq_id,
            status=status,
            department_id=dept_id,
            idempotency_key=ikey,
            analysis={
                "category": cat,
                "priority": prio,
                "summary": title,
                "recommended_department_id": dept_id,
                "source": "demo_seed",
            },
        )
        session.add(c)
        session.flush()
        session.add(History(complaint_id=c.id, actor_id=student.id, status="SUBMITTED"))
        if status != "SUBMITTED":
            session.add(History(complaint_id=c.id, actor_id=admin.id, status=status))
        set_deadline(session, c, admin, "Initial SLA assignment")

    if not session.scalar(select(Item).limit(1)):
        session.add(
            Item(
                user_id=student.id,
                kind="LOST",
                category="Electronics",
                description="Black Dell USB-C laptop charger left near front row desk.",
                color="Black",
                location="Room 101",
                occurred_at=now_utc - timedelta(hours=5),
                status="OPEN",
            )
        )
        session.add(
            Item(
                user_id=faculty.id,
                kind="FOUND",
                category="Electronics",
                description="Found a black 65W USB-C power adapter after morning lecture.",
                color="Black",
                location="Academic Block · Room 101",
                occurred_at=now_utc - timedelta(hours=3),
                status="OPEN",
            )
        )

    if not session.scalar(select(Notification).limit(1)):
        session.add(Notification(user_id=student.id, message="Repair evidence uploaded for Projector HDMI port (#4). Please verify.", kind="VERIFICATION", read=False))
        session.add(Notification(user_id=staff.id, message="Lab 204 AC unit leaking water assigned to your queue.", kind="ASSIGNMENT", read=False))

    session.flush()
    detect(session)

print("Demo campus data seeded successfully.")
