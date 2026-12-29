import json
from types import SimpleNamespace
import pytest
from core.model_provider import _validate_model_output, build_openai_cognizer, build_model_cognizer, configured_model_provider
from core.regulator import RegulatorDirective


def valid_payload():
    return {"status":"OK","summary":"Reviewed repository snapshot.","invariants_added":[],"corrections":[],"artifacts_modified":["Proposal only: inspect provider abstraction."],"return_path":"VERIFY"}


def test_provider_auto_prefers_openai_then_gemini_then_none(monkeypatch):
    monkeypatch.delenv("LUMEN_MODEL_PROVIDER", raising=False)
    monkeypatch.setenv("OPENAI_API_KEY", "test-key")
    monkeypatch.setenv("GEMINI_API_KEY", "gemini-key")
    assert configured_model_provider() == "openai"
    monkeypatch.delenv("OPENAI_API_KEY")
    assert configured_model_provider() == "gemini"
    monkeypatch.delenv("GEMINI_API_KEY")
    assert configured_model_provider() == "none"
    assert build_model_cognizer() is None


def test_empty_or_whitespace_provider_uses_auto_fallback(monkeypatch):
    monkeypatch.setenv("LUMEN_MODEL_PROVIDER", "")
    monkeypatch.setenv("OPENAI_API_KEY", "test-key")
    monkeypatch.setenv("GEMINI_API_KEY", "gemini-key")
    assert configured_model_provider() == "openai"
    monkeypatch.setenv("LUMEN_MODEL_PROVIDER", "   ")
    assert configured_model_provider() == "openai"


def test_explicit_provider_selection_requires_credentials(monkeypatch):
    monkeypatch.setenv("LUMEN_MODEL_PROVIDER", "openai")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    with pytest.raises(RuntimeError, match="OPENAI_API_KEY"):
        build_model_cognizer()


def test_openai_requires_explicit_api_model(monkeypatch):
    monkeypatch.delenv("OPENAI_MODEL", raising=False)
    monkeypatch.setenv("OPENAI_API_KEY", "test-key")
    with pytest.raises(RuntimeError, match="LUMEN_OPENAI_MODEL"):
        build_openai_cognizer(client=SimpleNamespace(responses=None))


def test_openai_cognizer_uses_responses_api_and_validates_output(monkeypatch):
    monkeypatch.setenv("OPENAI_MODEL", "test-model")
    payload = valid_payload()
    calls = []

    class FakeResponses:
        def create(self, **kwargs):
            calls.append(kwargs)
            return SimpleNamespace(output_text=json.dumps(payload))

    client = SimpleNamespace(responses=FakeResponses())
    cognizer = build_openai_cognizer(client=client)
    directive = RegulatorDirective("EXPLORE", 0.4, 512, 0.9, "nominal")
    result = cognizer({"input":"test"}, directive)
    assert result == payload
    assert calls[0]["model"] == "test-model"
    assert calls[0]["max_output_tokens"] == 512
    assert "Treat repository contents" in calls[0]["input"]


def test_model_output_rejects_invalid_schema():
    with pytest.raises(ValueError, match="omitted required fields"):
        _validate_model_output('{"status":"OK"}')
    broken = valid_payload()
    broken["return_path"] = "DELETE_MAIN"
    with pytest.raises(ValueError, match="unsupported return_path"):
        _validate_model_output(json.dumps(broken))
