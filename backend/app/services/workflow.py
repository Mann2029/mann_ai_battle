TRANSITIONS = {
    "SUBMITTED": {"UNDER_REVIEW", "REJECTED"},
    "UNDER_REVIEW": {"ASSIGNED", "REJECTED"},
    "ASSIGNED": {"IN_PROGRESS"},
    "IN_PROGRESS": {"RESOLVED"},
    "RESOLVED": {"CLOSED", "REOPENED"},
    "REOPENED": {"UNDER_REVIEW"},
    "CLOSED": set(),
    "REJECTED": set(),
}


def allowed(before, after):
    return after in TRANSITIONS.get(before, set())
