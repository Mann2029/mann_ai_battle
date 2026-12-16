from app.database.session import Session
from app.services.recurrence import detect

if __name__ == "__main__":
    with Session.begin() as session:
        print("Detected", detect(session), "recurring groups")
