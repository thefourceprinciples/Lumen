"""Human-declared review records bound to exact UFAP assessment and evidence.

Pure validation only. Actor identity, credentials, institutional authority,
persistence, and execution are outside this module.
"""
from __future__ import annotations

from datetime import datetime
import hashlib
import json
import re

REVIEW_SCHEMA = "UFAP_STEWARD_REVIEW_V1"
DECISIONS = {"APPROVE", "HOLD", "REJECT"}
_HEX = re.compile(r"^[a-f0-9]{64}$")
_UTC = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")


def canonical_digest(value):
    """Hash finite JSON data using stable UTF-8 canonical serialization."""
    try:
        encoded = json.dumps(
            value, sort_keys=True, separators=(",", ":"),
            ensure_ascii=False, allow_nan=False,
        ).encode("utf-8")
    except (TypeError, ValueError, UnicodeError) as exc:
        raise ValueError("Review content must be finite JSON data") from exc
    return hashlib.sha256(encoded).hexdigest()


def validate_review(record, *, assessment_sha256):
    """Validate a review's structure and exact assessment/evidence references."""
    required = {
        "schema", "kind", "review_id", "assessment_sha256", "evidence_refs",
        "limitations", "actor_id", "decision", "rationale", "reviewed_at",
        "policy_ref",
    }
    if type(record) is not dict or set(record) != required:
        raise ValueError("Review has missing or undeclared fields")
    if record["schema"] != REVIEW_SCHEMA or record["kind"] != "UFAP_STEWARD_REVIEW":
        raise ValueError("Invalid UFAP steward review type")
    if type(assessment_sha256) is not str or not _HEX.fullmatch(assessment_sha256):
        raise ValueError("Assessment digest must be lowercase SHA-256")
    if type(record["assessment_sha256"]) is not str or not _HEX.fullmatch(record["assessment_sha256"]):
        raise ValueError("Review assessment digest must be lowercase SHA-256")
    if record["assessment_sha256"] != assessment_sha256:
        raise ValueError("Review does not bind to the supplied assessment")
    for field, limit in (("review_id", 128), ("actor_id", 200),
                         ("rationale", 4000), ("policy_ref", 200)):
        value = record[field]
        if type(value) is not str or not value.strip() or len(value) > limit:
            raise ValueError(f"Invalid review field: {field}")
    if type(record["decision"]) is not str or record["decision"] not in DECISIONS:
        raise ValueError("Decision must be APPROVE, HOLD, or REJECT")
    refs = record["evidence_refs"]
    if type(refs) is not list or len(refs) > 128:
        raise ValueError("Evidence references must be a list of at most 128 items")
    seen = set()
    for item in refs:
        if type(item) is not dict or set(item) != {"reference", "sha256"}:
            raise ValueError("Each evidence reference requires exactly reference and sha256")
        reference = item["reference"]
        digest = item["sha256"]
        if type(reference) is not str or not reference.strip() or len(reference) > 1024:
            raise ValueError("Evidence reference must be non-empty text up to 1024 characters")
        if type(digest) is not str or not _HEX.fullmatch(digest):
            raise ValueError("Evidence reference digest must be lowercase SHA-256")
        key = (reference, digest)
        if key in seen:
            raise ValueError("Duplicate evidence reference")
        seen.add(key)
    limitations = record["limitations"]
    if type(limitations) is not list or len(limitations) > 128:
        raise ValueError("Review limitations must be a list of at most 128 items")
    for item in limitations:
        if type(item) is not str or not item.strip() or len(item) > 2000:
            raise ValueError("Each review limitation must be non-empty text up to 2000 characters")
    timestamp = record["reviewed_at"]
    if type(timestamp) is not str or not _UTC.fullmatch(timestamp):
        raise ValueError("Review timestamp must be UTC with second precision")
    try:
        datetime.strptime(timestamp, "%Y-%m-%dT%H:%M:%SZ")
    except ValueError as exc:
        raise ValueError("Invalid review timestamp") from exc
    return record


def review_digest(record, *, assessment_sha256):
    """Return the stable digest of a validated review record."""
    return canonical_digest(validate_review(
        record, assessment_sha256=assessment_sha256
    ))


REVOCATION_SCHEMA = "UFAP_STEWARD_REVOCATION_V1"


def validate_revocation(record, *, prior_review, assessment_sha256):
    """Validate a new revocation event against the exact persisted review."""
    required = {
        "schema", "kind", "revocation_id", "prior_review_sha256",
        "actor_id", "reason", "revoked_at", "policy_ref",
    }
    if type(record) is not dict or set(record) != required:
        raise ValueError("Revocation has missing or undeclared fields")
    if record["schema"] != REVOCATION_SCHEMA or record["kind"] != "UFAP_STEWARD_REVOCATION":
        raise ValueError("Invalid UFAP steward revocation type")
    expected = review_digest(prior_review, assessment_sha256=assessment_sha256)
    if type(record["prior_review_sha256"]) is not str or record["prior_review_sha256"] != expected:
        raise ValueError("Revocation does not bind to the exact prior review")
    for field, limit in (("revocation_id", 128), ("actor_id", 200),
                         ("reason", 4000), ("policy_ref", 200)):
        value = record[field]
        if type(value) is not str or not value.strip() or len(value) > limit:
            raise ValueError(f"Invalid revocation field: {field}")
    timestamp = record["revoked_at"]
    if type(timestamp) is not str or not _UTC.fullmatch(timestamp):
        raise ValueError("Revocation timestamp must be UTC with second precision")
    try:
        datetime.strptime(timestamp, "%Y-%m-%dT%H:%M:%SZ")
    except ValueError as exc:
        raise ValueError("Invalid revocation timestamp") from exc
    return record


def revocation_digest(record, *, prior_review, assessment_sha256):
    return canonical_digest(validate_revocation(
        record, prior_review=prior_review,
        assessment_sha256=assessment_sha256,
    ))
