from fastapi.testclient import TestClient

from api.server import app


def test_raw_upload_endpoint_streams_text_file():
    client = TestClient(app)
    response = client.post(
        "/files/parse",
        content=b"hello from Lumen",
        headers={"X-Filename": "sample.txt", "Content-Type": "application/octet-stream"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["filename"] == "sample.txt"
    assert payload["preview"] == "hello from Lumen"
    assert payload["persisted"] is False


def test_raw_upload_endpoint_requires_filename():
    client = TestClient(app)
    response = client.post("/files/parse", content=b"data")
    assert response.status_code == 400
