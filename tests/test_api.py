from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_reports_local_only_runtime():
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["billing"] == "local-only; no paid API configured"


def test_homepage_is_served():
    response = client.get("/")
    assert response.status_code == 200
    assert "استوديو توليد الصور" in response.text


def test_image_endpoint_rejects_path_traversal():
    response = client.get("/api/images/../secrets.png")
    assert response.status_code in (404, 422)
