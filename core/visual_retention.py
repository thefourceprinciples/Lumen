"""Pure retention request checks; not authentication or consent proof."""
from datetime import datetime, timezone, timedelta
from core.visual_evidence import _fields, _digest, _time, _text

SCHEMA = "VISUAL_RETENTION_REQUEST_V1"


def _utc(value):
    _time(value)
    return datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def validate_retention_request(request, *, record_sha256, destination_id,
                               now, max_seconds):
    """Validate a proposed request against trusted caller policy; never write."""
    _fields(request, ("schema", "record_sha256", "destination_id",
                      "requested_at", "expires_at"))
    if request["schema"] != SCHEMA:
        raise ValueError("Invalid retention request schema.")
    _digest(record_sha256)
    _digest(request["record_sha256"])
    if request["record_sha256"] != record_sha256:
        raise ValueError("Record mismatch.")
    _text(destination_id, 200)
    _text(request["destination_id"], 200)
    if request["destination_id"] != destination_id:
        raise ValueError("Destination mismatch.")
    if type(max_seconds) is not int or max_seconds <= 0:
        raise ValueError("Invalid retention policy.")
    if not isinstance(now, datetime) or now.utcoffset() is None:
        raise ValueError("Expected timezone-aware current time.")
    start, end = _utc(request["requested_at"]), _utc(request["expires_at"])
    if not start <= now < end:
        raise ValueError("Request is not currently valid.")
    if (end - start).total_seconds() > max_seconds:
        raise ValueError("Retention exceeds policy.")
    return request
