from fastapi.testclient import TestClient

from api.server import app
from research.veyra.atelier import example as veyra_example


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


def test_veyra_durable_review_routes_require_runtime_token(monkeypatch):
    monkeypatch.setenv("LUMEN_API_TOKEN", "atelier-test-token")
    client = TestClient(app)
    paths = [
        ("/atelier/veyra/review/commit", {}),
        ("/atelier/veyra/review/revoke", {}),
        ("/atelier/veyra/review/history", None),
    ]
    for path, payload in paths:
        response = client.get(path) if payload is None else client.post(path, json=payload)
        assert response.status_code == 401


def test_veyra_scene_endpoint_requires_runtime_token_and_returns_valid_scene(monkeypatch):
    monkeypatch.setenv("LUMEN_API_TOKEN", "atelier-test-token")
    client = TestClient(app)

    denied = client.post("/atelier/veyra/scene", json=veyra_example())
    assert denied.status_code == 401

    response = client.post(
        "/atelier/veyra/scene",
        json=veyra_example(),
        headers={"Authorization": "Bearer atelier-test-token"},
    )
    assert response.status_code == 200
    scene = response.json()
    assert scene["schema_version"] == "LKI_SCENE_V1"
    assert scene["domain"] == "veyra"
    assert scene["reality_status"] == "computational_model"
    assert scene["domain_data"]["world_spec_version"] == "0.3.0"
    assert len([item for item in scene["entities"] if item["entity_type"] == "environment"]) == 9
    assert len(scene["domain_data"]["metrics"]["phases"]) == 4
    assert all(item["epistemic_status"] == "simulated" for item in scene["entities"])


def test_veyra_scene_endpoint_rejects_invalid_design(monkeypatch):
    monkeypatch.setenv("LUMEN_API_TOKEN", "atelier-test-token")
    client = TestClient(app)
    response = client.post(
        "/atelier/veyra/scene",
        json={"name": "invalid", "cycles": 1, "nodes": [], "edges": []},
        headers={"Authorization": "Bearer atelier-test-token"},
    )
    assert response.status_code == 422
