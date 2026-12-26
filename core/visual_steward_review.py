"""Pure steward review and revocation record validation; no identity authority."""
from __future__ import annotations

import hashlib
import json

from core.visual_evidence import _digest, _fields, _text, _time

REVIEW_SCHEMA = "VISUAL_STEWARD_REVIEW_V1"
REVOCATION_SCHEMA = "VISUAL_STEWARD_REVOCATION_V1"
DECISIONS = {"APPROVE", "HOLD", "REJECT"}


def _canonical_digest(record):
    encoded = json.dumps(record, sort_keys=True, separators=(",", ":"),
                         ensure_ascii=True, allow_nan=False).encode("ascii")
    return hashlib.sha256(encoded).hexdigest()


def validate_review(record, *, target_sha256):
    """Validate a review's structure and target; actor identity is external."""
    _fields(record, ("schema", "kind", "target_sha256", "actor_id",
                     "decision", "rationale", "reviewed_at", "policy_ref"))
    if record["schema"] != REVIEW_SCHEMA or record["kind"] != "STEWARD_REVIEW":
        raise ValueError("Invalid review type.")
    _digest(target_sha256)
    _digest(record["target_sha256"])
    if record["target_sha256"] != target_sha256:
        raise ValueError("Review target mismatch.")
    _text(record["actor_id"], 200)
    decision = record["decision"]
    if not isinstance(decision, str) or decision not in DECISIONS:
        raise ValueError("Invalid review decision.")
    _text(record["rationale"], 4000)
    _time(record["reviewed_at"])
    _text(record["policy_ref"], 200)
    return record


def review_digest(record, *, target_sha256):
    return _canonical_digest(validate_review(record, target_sha256=target_sha256))


def validate_revocation(record, *, prior_review, prior_review_sha256):
    """A revocation is a new record; it never mutates the original review."""
    _fields(record, ("schema", "kind", "prior_review_sha256", "actor_id",
                     "reason", "revoked_at", "policy_ref"))
    if record["schema"] != REVOCATION_SCHEMA or record["kind"] != "STEWARD_REVOCATION":
        raise ValueError("Invalid revocation type.")
    _digest(prior_review_sha256)
    _digest(record["prior_review_sha256"])
    if not isinstance(prior_review, dict) or "target_sha256" not in prior_review:
        raise ValueError("Invalid prior review record.")
    expected = review_digest(
        prior_review, target_sha256=prior_review["target_sha256"])
    if expected != prior_review_sha256 or record["prior_review_sha256"] != expected:
        raise ValueError("Prior review reference mismatch.")
    _text(record["actor_id"], 200)
    _text(record["reason"], 4000)
    _time(record["revoked_at"])
    _text(record["policy_ref"], 200)
    return record


def revocation_digest(record, *, prior_review, prior_review_sha256):
    return _canonical_digest(validate_revocation(
        record, prior_review=prior_review,
        prior_review_sha256=prior_review_sha256))
