import hashlib
import io
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from PIL import Image

from core.vision_observation import (
    MAX_IMAGE_BYTES, interpret_openai, validate_png,
)


def png():
    stream = io.BytesIO()
    Image.new("RGB", (8, 8), "white").save(stream, format="PNG")
    return stream.getvalue()


def test_digest_and_unverified_result():
    image = png()
    client = Mock()
    client.responses.create.return_value = SimpleNamespace(
        status="completed", output_text="A white square."
    )
    result = interpret_openai(image, "Describe.", client=client, model="test-model")
    assert result["image_sha256"] == hashlib.sha256(image).hexdigest()
    assert result["status"] == "INTERPRETED_UNVERIFIED"
    assert result["provider"] == "openai"
    assert result["model"] == "test-model"
    call = client.responses.create.call_args.kwargs
    assert call["store"] is False
    assert call["input"][0]["content"][1]["image_url"].startswith("data:image/png;base64,")


@pytest.mark.parametrize("image", [b"", b"not an image", b"x" * (MAX_IMAGE_BYTES + 1)])
def test_invalid_image_never_reaches_provider(image):
    client = Mock()
    with pytest.raises(ValueError):
        interpret_openai(image, client=client, model="test-model")
    client.responses.create.assert_not_called()


def test_question_bound():
    client = Mock()
    with pytest.raises(ValueError):
        interpret_openai(png(), "x" * 1001, client=client, model="test-model")
    client.responses.create.assert_not_called()


def test_incomplete_response_fails_closed():
    client = Mock()
    client.responses.create.return_value = SimpleNamespace(status="incomplete", output_text="partial")
    with pytest.raises(RuntimeError):
        interpret_openai(png(), client=client, model="test-model")


def test_missing_model_fails_closed(monkeypatch):
    monkeypatch.delenv("LUMEN_VISION_MODEL", raising=False)
    client = Mock()
    with pytest.raises(RuntimeError):
        interpret_openai(png(), client=client)
    client.responses.create.assert_not_called()


def test_truncated_png_rejected():
    with pytest.raises(ValueError):
        validate_png(png()[:30])
