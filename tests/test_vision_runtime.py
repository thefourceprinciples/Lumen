import base64
import hashlib
import io
from unittest.mock import patch

from fastapi.testclient import TestClient
from PIL import Image

from api.server import app


def payload():
    buf = io.BytesIO()
    Image.new("RGB", (4, 4), "white").save(buf, format="PNG")
    data = buf.getvalue()
    return dict(image_base64=base64.b64encode(data).decode(),
                image_sha256=hashlib.sha256(data).hexdigest(),
                provider="openai", consent=True)


def test_consent_and_digest(monkeypatch):
    monkeypatch.delenv("LUMEN_API_TOKEN", raising=False)
    client = TestClient(app, client=("127.0.0.1", 1234))
    with patch("api.server.interpret_openai") as provider:
        p = payload()
        p["consent"] = False
        assert client.post("/vision/interpret", json=p).status_code == 400
        p["consent"] = "true"
        assert client.post("/vision/interpret", json=p).status_code == 422
        p["consent"] = True
        p["image_sha256"] = "0" * 64
        assert client.post("/vision/interpret", json=p).status_code == 422
        provider.assert_not_called()


def test_interpret_and_provider_failure(monkeypatch):
    monkeypatch.delenv("LUMEN_API_TOKEN", raising=False)
    client = TestClient(app, client=("127.0.0.1", 1234))
    with patch("api.server.interpret_openai") as provider:
        provider.return_value = {"status": "INTERPRETED_UNVERIFIED"}
        response = client.post("/vision/interpret", json=payload())
        assert response.status_code == 200
        assert response.json()["status"] == "INTERPRETED_UNVERIFIED"
        provider.side_effect = RuntimeError("private provider error")
        response = client.post("/vision/interpret", json=payload())
        assert response.status_code == 503
        assert "private provider error" not in response.text
