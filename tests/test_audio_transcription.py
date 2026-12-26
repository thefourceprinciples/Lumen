import hashlib
from types import SimpleNamespace
from unittest.mock import patch

import pytest

from core.audio_transcription import (
    get_audio_provider_config, transcribe_openai, transcribe_with_provider, validate_audio,
)
from api.server import app
from fastapi.testclient import TestClient


WEBM = b"\x1a\x45\xdf\xa3" + b"synthetic-test-audio"


def test_validate_audio_checks_size_type_signature_and_digest():
    expected = hashlib.sha256(WEBM).hexdigest()
    assert validate_audio(WEBM, "audio/webm") == expected
    with pytest.raises(ValueError, match="Unsupported audio media type"):
        validate_audio(WEBM, "audio/unknown")
    with pytest.raises(ValueError, match="do not match"):
        validate_audio(b"OggS" + b"test", "audio/webm")
    with pytest.raises(ValueError, match="non-empty"):
        validate_audio(b"", "audio/webm")


def test_transcribe_openai_uses_configured_model_and_returns_unverified_text(monkeypatch):
    monkeypatch.setenv("LUMEN_AUDIO_MODEL", "test-transcription-model")
    calls = []

    class FakeTranscriptions:
        def create(self, **kwargs):
            calls.append(kwargs)
            return SimpleNamespace(text="  hello Lumen  ")

    client = SimpleNamespace(audio=SimpleNamespace(transcriptions=FakeTranscriptions()))
    result = transcribe_openai(WEBM, "audio/webm", client=client)
    assert result == {
        "status": "TRANSCRIBED_UNVERIFIED",
        "audio_sha256": hashlib.sha256(WEBM).hexdigest(),
        "provider": "openai",
        "model": "test-transcription-model",
        "transcript": "hello Lumen",
    }
    assert calls[0]["model"] == "test-transcription-model"
    assert calls[0]["file"][0] == "lumen-recording.webm"
    assert calls[0]["file"][2] == "audio/webm"


def test_transcribe_openai_requires_model_and_nonempty_provider_text(monkeypatch):
    monkeypatch.delenv("LUMEN_AUDIO_MODEL", raising=False)
    with pytest.raises(RuntimeError, match="LUMEN_AUDIO_MODEL"):
        transcribe_openai(WEBM, "audio/webm", client=object())
    monkeypatch.setenv("LUMEN_AUDIO_MODEL", "test-model")
    client = SimpleNamespace(audio=SimpleNamespace(
        transcriptions=SimpleNamespace(create=lambda **kwargs: SimpleNamespace(text="  "))
    ))
    with pytest.raises(RuntimeError, match="no text"):
        transcribe_openai(WEBM, "audio/webm", client=client)


def _payload(audio=WEBM, media_type="audio/webm", consent=True):
    import base64
    return {
        "audio_base64": base64.b64encode(audio).decode("ascii"),
        "audio_sha256": hashlib.sha256(audio).hexdigest(),
        "media_type": media_type,
        "provider": "openai",
        "consent": consent,
    }


def test_audio_route_requires_consent_and_matching_digest(monkeypatch):
    monkeypatch.delenv("LUMEN_API_TOKEN", raising=False)
    client = TestClient(app, client=("127.0.0.1", 1234))
    with patch("api.server.transcribe_with_provider") as provider:
        payload = _payload(consent=False)
        assert client.post("/audio/transcribe", json=payload).status_code == 400
        payload = _payload()
        payload["audio_sha256"] = "0" * 64
        assert client.post("/audio/transcribe", json=payload).status_code == 422
        provider.assert_not_called()


def test_audio_route_returns_transcript_and_sanitizes_provider_errors(monkeypatch):
    monkeypatch.delenv("LUMEN_API_TOKEN", raising=False)
    client = TestClient(app, client=("127.0.0.1", 1234))
    with patch("api.server.transcribe_with_provider") as provider:
        provider.return_value = {"status": "TRANSCRIBED_UNVERIFIED", "transcript": "hello"}
        response = client.post("/audio/transcribe", json=_payload())
        assert response.status_code == 200
        assert response.json()["transcript"] == "hello"
        provider.side_effect = RuntimeError("private provider details")
        response = client.post("/audio/transcribe", json=_payload())
        assert response.status_code == 503
        assert "private provider details" not in response.text


def test_audio_config_discloses_provider_without_credentials(monkeypatch):
    monkeypatch.delenv("LUMEN_API_TOKEN", raising=False)
    monkeypatch.setenv("LUMEN_AUDIO_PROVIDER", "openai")
    monkeypatch.setenv("LUMEN_AUDIO_MODEL", "test-model")
    monkeypatch.setenv("OPENAI_API_KEY", "secret-never-return")
    client = TestClient(app, client=("127.0.0.1", 1234))
    response = client.get("/audio/config")
    assert response.status_code == 200
    assert response.json() == {
        "provider": "openai", "model": "test-model", "configured": True,
        "available_providers": ["openai"],
    }
    assert "secret-never-return" not in response.text


def test_provider_dispatch_is_explicit_and_fails_closed(monkeypatch):
    monkeypatch.setenv("LUMEN_AUDIO_PROVIDER", "openai")
    monkeypatch.setenv("LUMEN_AUDIO_MODEL", "test-model")
    monkeypatch.setenv("OPENAI_API_KEY", "test-key")
    with pytest.raises(ValueError, match="does not match runtime configuration"):
        transcribe_with_provider(WEBM, "audio/webm", provider="other")
    monkeypatch.setenv("LUMEN_AUDIO_PROVIDER", "unregistered")
    config = get_audio_provider_config()
    assert config == {
        "provider": "unregistered", "model": "", "configured": False,
        "available_providers": ["openai"],
    }
    with pytest.raises(ValueError, match="Unsupported transcription provider"):
        transcribe_with_provider(WEBM, "audio/webm", provider="unregistered")


def test_provider_dispatch_requires_provider_credentials(monkeypatch):
    monkeypatch.setenv("LUMEN_AUDIO_PROVIDER", "openai")
    monkeypatch.setenv("LUMEN_AUDIO_MODEL", "test-model")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    with pytest.raises(RuntimeError, match="not configured"):
        transcribe_with_provider(WEBM, "audio/webm", provider="openai")
