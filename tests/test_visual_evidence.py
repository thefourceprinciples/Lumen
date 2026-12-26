import hashlib
import io

import pytest
from PIL import Image

from core.visual_evidence import (
    PRIMARY, DERIVED, primary_digest, derived_digest, validate_primary,
    validate_derived,
)


def records():
    buf = io.BytesIO()
    Image.new("RGB", (4, 3), "white").save(buf, format="PNG")
    image = buf.getvalue()
    p = dict(schema=PRIMARY, kind="WITNESS_PRIMARY",
             image_sha256=hashlib.sha256(image).hexdigest(),
             media_type="image/png", width=4, height=3,
             acquired_at=None, provenance="Unknown capture source")
    d = dict(schema=DERIVED, kind="SYNTHESIS_DERIVED",
             primary_sha256=primary_digest(p, image),
             image_sha256=p["image_sha256"], provider="openai", model="test",
             question="", interpreted_at="2026-12-26T12:00:00Z",
             status="INTERPRETED_UNVERIFIED", interpretation="A white field.")
    return image, p, d


def test_stable_hash_and_order():
    image, p, d = records()
    assert primary_digest(p, image) == primary_digest(dict(reversed(list(p.items()))), image)
    assert derived_digest(d, p, image) == derived_digest(d, p, image)


@pytest.mark.parametrize("field,value", [
    ("width", True), ("width", float("nan")), ("height", 2),
    ("image_sha256", "0" * 64), ("acquired_at", "2026-02-30T00:00:00Z"),
    ("provenance", ""), ("kind", "SYNTHESIS_DERIVED"),
])
def test_primary_rejects(field, value):
    image, p, _ = records()
    p[field] = value
    with pytest.raises(ValueError):
        validate_primary(p, image)


def test_invalid_bytes_and_extra_fields():
    image, p, _ = records()
    with pytest.raises(ValueError):
        validate_primary(p, b"not png")
    p["approved"] = True
    with pytest.raises(ValueError):
        validate_primary(p, image)


@pytest.mark.parametrize("field,value", [
    ("primary_sha256", "0" * 64), ("image_sha256", "0" * 64),
    ("status", "VERIFIED"), ("model", ""), ("question", float("inf")),
    ("interpreted_at", "yesterday"), ("interpretation", ""),
])
def test_derived_rejects(field, value):
    image, p, d = records()
    d[field] = value
    with pytest.raises(ValueError):
        validate_derived(d, p, image)


def test_primary_provenance_change_invalidates_link():
    image, p, d = records()
    p["provenance"] = "Different source"
    with pytest.raises(ValueError):
        validate_derived(d, p, image)


def test_no_review_fields():
    image, p, d = records()
    d["review"] = "approved"
    with pytest.raises(ValueError):
        validate_derived(d, p, image)
