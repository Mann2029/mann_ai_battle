from difflib import SequenceMatcher


def match(a, b):
    score = 0.0
    reasons = []
    for key, weight in [("category", 0.3), ("color", 0.15), ("location", 0.2)]:
        av, bv = getattr(a, key).strip().lower(), getattr(b, key).strip().lower()
        if av and av == bv:
            score += weight
            reasons.append(key + " matches")
    ratio = SequenceMatcher(None, a.description.lower(), b.description.lower()).ratio()
    score += ratio * 0.25
    if abs((a.occurred_at - b.occurred_at).total_seconds()) <= 7 * 86400:
        score += 0.1
        reasons.append("within seven days")
    return round(score, 3), "; ".join(
        reasons
    ) + f"; description similarity {ratio:.2f}. Ranking score, not proof of ownership."
