from fastapi.testclient import TestClient

from api.server import app


def test_veyra_conformance_endpoint_requires_runtime_token(monkeypatch):
    monkeypatch.setenv("LUMEN_API_TOKEN", "atelier-test-token")
    client = TestClient(app)

    denied = client.post("/atelier/veyra/conformance", json={})
    assert denied.status_code == 401

    malformed = client.post(
        "/atelier/veyra/conformance",
        json={},
        headers={"Authorization": "Bearer atelier-test-token"},
    )
    assert malformed.status_code == 422


def test_veyra_steward_review_endpoint_requires_runtime_token(monkeypatch):
    monkeypatch.setenv("LUMEN_API_TOKEN", "atelier-test-token")
    client = TestClient(app)

    denied = client.post("/atelier/veyra/review", json={})
    assert denied.status_code == 401

    malformed = client.post(
        "/atelier/veyra/review",
        json={},
        headers={"Authorization": "Bearer atelier-test-token"},
    )
    assert malformed.status_code == 422
