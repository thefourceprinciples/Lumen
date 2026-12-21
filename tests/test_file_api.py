from fastapi.testclient import TestClient

from api.server import app


def test_raw_upload_endpoint_streams_text_file(monkeypatch):
    monkeypatch.setenv("LUMEN_INGEST_TOKEN", "test-token")
    client = TestClient(app)
    response = client.post(
        "/files/parse",
        content=b"hello from Lumen",
        headers={"X-Filename": "sample.txt", "Content-Type": "application/octet-stream", "Authorization": "Bearer test-token"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["filename"] == "sample.txt"
    assert payload["preview"] == "hello from Lumen"
    assert payload["persisted"] is False


def test_raw_upload_endpoint_requires_filename(monkeypatch):
    monkeypatch.setenv("LUMEN_INGEST_TOKEN", "test-token")
    client = TestClient(app)
    response = client.post("/files/parse", content=b"data", headers={"Authorization": "Bearer test-token"})
    assert response.status_code == 400


def test_raw_upload_endpoint_requires_authentication(monkeypatch):
    monkeypatch.setenv("LUMEN_INGEST_TOKEN", "test-token")
    response = TestClient(app).post("/files/parse", content=b"data", headers={"X-Filename": "a.txt"})
    assert response.status_code == 401
