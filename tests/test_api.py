from fastapi.testclient import TestClient

from app import main
from app.main import app

client = TestClient(app)


def test_health_reports_local_only_runtime():
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["billing"] == "local-only; no paid API configured"
    assert body["minimum_ram_gb"] >= 8


def test_generation_is_blocked_when_ram_is_below_minimum(monkeypatch):
    monkeypatch.setattr(main, "get_total_memory_gb", lambda: 4.0)
    response = client.post("/api/generate", json={"prompt": "A small test image"})
    assert response.status_code == 503
    assert "4.0GB" in response.json()["detail"]
    assert main.PIPELINE is None


def test_generation_is_blocked_when_ram_cannot_be_detected(monkeypatch):
    monkeypatch.setattr(main, "get_total_memory_gb", lambda: None)
    response = client.post("/api/generate", json={"prompt": "A small test image"})
    assert response.status_code == 503
    assert main.PIPELINE is None


def test_homepage_is_served():
    response = client.get("/")
    assert response.status_code == 200
    assert "استوديو توليد الصور" in response.text


def test_image_endpoint_rejects_path_traversal():
    response = client.get("/api/images/../secrets.png")
    assert response.status_code in (404, 422)
