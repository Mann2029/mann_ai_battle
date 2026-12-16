import httpx

with httpx.Client(base_url="http://127.0.0.1:8000", timeout=10) as client:
    for path in ["/api/v1/health", "/api/v1/health/ready", "/openapi.json"]:
        response = client.get(path)
        response.raise_for_status()
        print(path, response.status_code)
