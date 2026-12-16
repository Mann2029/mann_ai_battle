from app.ai.gemini_client import classify
from app.schemas import Report

result = classify(
    Report(
        title="Water leak", description="A pipe is leaking in classroom A", location="A"
    )
)
assert result["source"] == "gemini", (
    "Live AI unavailable; check model, credentials and quota"
)
print("Live Gemini classification verified:", result["category"])
