"""Bounded recorded-audio transcription adapter. No persistence or ledger access."""
from __future__ import annotations

import hashlib
import io
import os

MAX_AUDIO_BYTES = 10 * 1024 * 1024
AUDIO_TYPES = {
    "audio/webm": ("webm", lambda data: data.startswith(b"\x1a\x45\xdf\xa3")),
    "audio/mp4": ("mp4", lambda data: len(data) >= 8 and data[4:8] == b"ftyp"),
    "audio/ogg": ("ogg", lambda data: data.startswith(b"OggS")),
    "audio/wav": ("wav", lambda data: data.startswith(b"RIFF") and data[8:12] == b"WAVE"),
    "audio/mpeg": ("mp3", lambda data: data.startswith(b"ID3") or
                   (len(data) >= 2 and data[0] == 0xFF and data[1] & 0xE0 == 0xE0)),
    "audio/flac": ("flac", lambda data: data.startswith(b"fLaC")),
}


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


def transcribe_openai(audio: bytes, media_type: str, *, client=None,
                      model: str | None = None) -> dict:
    """Transcribe a completed recording after explicit caller-side consent."""
    digest = validate_audio(audio, media_type)
    model = model or os.environ.get("LUMEN_AUDIO_MODEL", "").strip()
    if not model:
        raise RuntimeError("Set LUMEN_AUDIO_MODEL to an audio transcription model.")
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
        "provider": "openai",
        "model": model,
        "transcript": transcript.strip(),
    }
