"""Bounded, provider-neutral audio transcription dispatch.

Adapters receive completed audio only after caller-side consent. This module has
no persistence, ledger, kernel, or actuator access.
"""
from __future__ import annotations

import hashlib
import io
import os
from typing import Protocol

MAX_AUDIO_BYTES = 10 * 1024 * 1024
AUDIO_TYPES = {
    "audio/webm": ("webm", lambda data: data.startswith(b"\\x1a\\x45\\xdf\\xa3")),
    "audio/mp4": ("mp4", lambda data: len(data) >= 8 and data[4:8] == b"ftyp"),
    "audio/ogg": ("ogg", lambda data: data.startswith(b"OggS")),
    "audio/wav": ("wav", lambda data: data.startswith(b"RIFF") and data[8:12] == b"WAVE"),
    "audio/mpeg": ("mp3", lambda data: data.startswith(b"ID3") or
                   (len(data) >= 2 and data[0] == 0xFF and data[1] & 0xE0 == 0xE0)),
    "audio/flac": ("flac", lambda data: data.startswith(b"fLaC")),
}


class AudioTranscriptionProvider(Protocol):
    """Contract implemented by a server-side transcription adapter."""

    name: str

    def model_name(self) -> str: ...

    def configured(self) -> bool: ...

    def transcribe(self, audio: bytes, media_type: str) -> dict: ...


def validate_audio(audio: bytes, media_type: str) -> str:
    """Validate a supported audio container and return its exact SHA-256 digest."""
    if not isinstance(audio, bytes) or not 0 < len(audio) <= MAX_AUDIO_BYTES:
        raise ValueError("Audio must be non-empty and no larger than 10 MiB.")
    if not isinstance(media_type, str) or media_type not in AUDIO_TYPES:
        raise ValueError("Unsupported audio media type.")
    _, signature_check = AUDIO_TYPES[media_type]
    if not signature_check(audio):
        raise ValueError("Audio bytes do not match the declared media type.")
    return hashlib.sha256(audio).hexdigest()


class OpenAITranscriptionProvider:
    name = "openai"

    def __init__(self, *, client=None):
        self._client = client

    def model_name(self) -> str:
        return os.environ.get("LUMEN_AUDIO_MODEL", "").strip()

    def configured(self) -> bool:
        return bool(self.model_name() and os.environ.get("OPENAI_API_KEY"))

    def transcribe(self, audio: bytes, media_type: str) -> dict:
        digest = validate_audio(audio, media_type)
        model = self.model_name()
        if not model:
            raise RuntimeError("Set LUMEN_AUDIO_MODEL to an audio transcription model.")
        client = self._client
        if client is None:
            key = os.environ.get("OPENAI_API_KEY")
            if not key:
                raise RuntimeError("Missing OPENAI_API_KEY.")
            from openai import OpenAI
            client = OpenAI(api_key=key, max_retries=0)
        extension = AUDIO_TYPES[media_type][0]
        uploaded_file = (f"lumen-recording.{extension}", io.BytesIO(audio), media_type)
        response = client.audio.transcriptions.create(model=model, file=uploaded_file)
        transcript = getattr(response, "text", None)
        if not isinstance(transcript, str) or not transcript.strip():
            raise RuntimeError("Transcription provider returned no text.")
        return {
            "status": "TRANSCRIBED_UNVERIFIED",
            "audio_sha256": digest,
            "provider": self.name,
            "model": model,
            "transcript": transcript.strip(),
        }


def _provider_registry() -> dict[str, AudioTranscriptionProvider]:
    """Return the explicitly supported adapters; no dynamic imports or fallback."""
    return {"openai": OpenAITranscriptionProvider()}


def get_audio_provider_config() -> dict:
    """Disclose the selected provider and configuration without exposing secrets."""
    selected = os.environ.get("LUMEN_AUDIO_PROVIDER", "openai").strip().lower()
    registry = _provider_registry()
    adapter = registry.get(selected)
    return {
        "provider": selected,
        "model": adapter.model_name() if adapter else "",
        "configured": bool(adapter and adapter.configured()),
        "available_providers": sorted(registry),
    }


def transcribe_with_provider(audio: bytes, media_type: str, *, provider: str) -> dict:
    """Dispatch only to the explicitly selected and registered provider."""
    validate_audio(audio, media_type)
    if not isinstance(provider, str) or not provider:
        raise ValueError("A transcription provider must be selected.")
    config = get_audio_provider_config()
    if provider != config["provider"]:
        raise ValueError("Requested transcription provider does not match runtime configuration.")
    adapter = _provider_registry().get(provider)
    if adapter is None:
        raise ValueError("Unsupported transcription provider.")
    if not adapter.configured():
        raise RuntimeError("Selected transcription provider is not configured.")
    return adapter.transcribe(audio, media_type)


def transcribe_openai(audio: bytes, media_type: str, *, client=None,
                      model: str | None = None) -> dict:
    """Compatibility helper for direct OpenAI adapter tests and callers."""
    adapter = OpenAITranscriptionProvider(client=client)
    if model is not None:
        # Explicit model injection is limited to this compatibility helper.
        original = adapter.model_name
        adapter.model_name = lambda: model
    return adapter.transcribe(audio, media_type)
