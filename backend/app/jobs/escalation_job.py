from app.database.session import Session
from app.services.upgrade import process_escalations

if __name__ == "__main__":
    with Session.begin() as session:
        print("Processed", process_escalations(session), "overdue complaints")
