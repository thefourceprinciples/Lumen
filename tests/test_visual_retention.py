import pytest
from datetime import datetime, timezone
from core.visual_retention import SCHEMA, validate_retention_request


def request():
    return dict(schema=SCHEMA, record_sha256="a" * 64, destination_id="local",
                requested_at="2026-12-26T12:00:00Z", expires_at="2026-12-26T13:00:00Z")


def check(r, **kwargs):
    args = dict(record_sha256="a" * 64, destination_id="local",
                now=datetime(2026, 12, 26, 12, 30, tzinfo=timezone.utc),
                max_seconds=3600)
    args.update(kwargs)
    return validate_retention_request(r, **args)


def test_valid():
    r = request()
    assert check(r) == r


@pytest.mark.parametrize("field,value", [
    ("record_sha256", "b" * 64), ("destination_id", "other"),
    ("expires_at", "2026-12-26T12:30:00Z"),
    ("requested_at", "2026-12-26T12:31:00Z"),
    ("expires_at", "invalid"), ("schema", "other"),
])
def test_reject(field, value):
    r = request()
    r[field] = value
    with pytest.raises(ValueError):
        check(r)


def test_policy_and_extra_fields():
    with pytest.raises(ValueError):
        check(request(), max_seconds=3599)
    with pytest.raises(ValueError):
        check(request(), max_seconds=True)
    with pytest.raises(ValueError):
        check(request(), now=datetime(2026, 12, 26))
    r = request()
    r["consent"] = True
    with pytest.raises(ValueError):
        check(r)
