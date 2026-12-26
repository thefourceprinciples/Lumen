"""Pure visual evidence metadata validation. No storage or authority."""
from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime

from core.vision_observation import validate_png

PRIMARY = "VISUAL_PRIMARY_V1"
DERIVED = "VISUAL_DERIVED_V1"
HEX = re.compile(r"[0-9a-f]{64}")
UTC = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z")


def _fields(record, expected):
    if type(record) is not dict or set(record) != set(expected):
        raise ValueError("Unexpected or missing fields.")


def _text(value, limit):
    if type(value) is not str or not value.strip() or len(value) > limit:
        raise ValueError("Invalid text field.")
    try:
        value.encode("utf-8")
    except UnicodeError as exc:
        raise ValueError("Invalid Unicode.") from exc


def _digest(value):
    if type(value) is not str or not HEX.fullmatch(value):
        raise ValueError("Invalid SHA-256 digest.")


def _time(value):
    if type(value) is not str or not UTC.fullmatch(value):
        raise ValueError("Expected UTC timestamp with second precision.")
    try:
        datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ")
    except ValueError as exc:
        raise ValueError("Invalid timestamp.") from exc


def validate_primary(record, image):
    """Validate metadata against exact PNG bytes; does not retain the image."""
    _fields(record, ("schema", "kind", "image_sha256", "media_type",
                     "width", "height", "acquired_at", "provenance"))
    if record["schema"] != PRIMARY or record["kind"] != "WITNESS_PRIMARY":
        raise ValueError("Invalid primary type.")
    _digest(record["image_sha256"])
    if record["media_type"] != "image/png":
        raise ValueError("Invalid media type.")
    if validate_png(image) != record["image_sha256"]:
        raise ValueError("Image digest mismatch.")
    from PIL import Image
    import io
    with Image.open(io.BytesIO(image)) as im:
        dimensions = im.size
    if any(type(record[k]) is not int or record[k] <= 0
           for k in ("width", "height")):
        raise ValueError("Invalid dimensions.")
    if dimensions != (record["width"], record["height"]):
        raise ValueError("Dimension mismatch.")
    if record["acquired_at"] is not None:
        _time(record["acquired_at"])
    _text(record["provenance"], 1000)
    return record


def _hash(record):
    # Only called on validated records containing strings, integers or null.
    data = json.dumps(record, sort_keys=True, separators=(",", ":"),
                      ensure_ascii=True, allow_nan=False).encode("ascii")
    return hashlib.sha256(data).hexdigest()


def primary_digest(record, image):
    return _hash(validate_primary(record, image))


def validate_derived(record, primary, image):
    """Resolve the exact primary record, not merely its image digest."""
    _fields(record, ("schema", "kind", "primary_sha256", "image_sha256",
                     "provider", "model", "question", "interpreted_at",
                     "status", "interpretation"))
    if record["schema"] != DERIVED or record["kind"] != "SYNTHESIS_DERIVED":
        raise ValueError("Invalid derived type.")
    if record["status"] != "INTERPRETED_UNVERIFIED":
        raise ValueError("Invalid interpretation status.")
    _digest(record["primary_sha256"])
    _digest(record["image_sha256"])
    if record["primary_sha256"] != primary_digest(primary, image):
        raise ValueError("Primary record mismatch.")
    if record["image_sha256"] != primary["image_sha256"]:
        raise ValueError("Image reference mismatch.")
    _text(record["provider"], 100)
    _text(record["model"], 200)
    if type(record["question"]) is not str or len(record["question"]) > 1000:
        raise ValueError("Invalid question.")
    if record["question"]:
        _text(record["question"], 1000)
    _time(record["interpreted_at"])
    _text(record["interpretation"], 16000)
    return record


def derived_digest(record, primary, image):
    return _hash(validate_derived(record, primary, image))
