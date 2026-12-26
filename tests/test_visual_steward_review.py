import pytest

from core.visual_steward_review import (
    REVIEW_SCHEMA, REVOCATION_SCHEMA, review_digest, revocation_digest,
    validate_review, validate_revocation,
)


def review():
    return dict(schema=REVIEW_SCHEMA, kind="STEWARD_REVIEW",
                target_sha256="a" * 64, actor_id="steward-1",
                decision="APPROVE", rationale="Reviewed source and context.",
                reviewed_at="2026-12-26T12:00:00Z", policy_ref="LKI-REVIEW-1")


def revocation(r, digest):
    return dict(schema=REVOCATION_SCHEMA, kind="STEWARD_REVOCATION",
                prior_review_sha256=digest, actor_id="steward-2",
                reason="New evidence invalidates the prior decision.",
                revoked_at="2026-12-26T13:00:00Z", policy_ref="LKI-REVIEW-1")


def test_review_digest_stable_and_bound():
    r = review()
    digest = review_digest(r, target_sha256="a" * 64)
    assert digest == review_digest(dict(reversed(list(r.items()))),
                                   target_sha256="a" * 64)
    with pytest.raises(ValueError):
        validate_review(r, target_sha256="b" * 64)


@pytest.mark.parametrize("field,value", [
    ("actor_id", ""), ("decision", "REVOKE"), ("decision", []),
    ("decision", {}), ("decision", None), ("rationale", ""),
    ("reviewed_at", "tomorrow"), ("policy_ref", ""),
    ("target_sha256", "bad"),
])
def test_review_rejects_invalid(field, value):
    r = review()
    r[field] = value
    with pytest.raises(ValueError):
        validate_review(r, target_sha256="a" * 64)


def test_review_rejects_extra_fields():
    r = review()
    r["verified"] = True
    with pytest.raises(ValueError):
        validate_review(r, target_sha256="a" * 64)


def test_revocation_is_separate_and_linked():
    r = review()
    digest = review_digest(r, target_sha256="a" * 64)
    v = revocation(r, digest)
    assert revocation_digest(v, prior_review=r, prior_review_sha256=digest)
    assert review_digest(r, target_sha256="a" * 64) == digest


def test_revocation_rejects_wrong_prior_and_bad_reason():
    r = review()
    digest = review_digest(r, target_sha256="a" * 64)
    v = revocation(r, digest)
    v["prior_review_sha256"] = "b" * 64
    with pytest.raises(ValueError):
        validate_revocation(v, prior_review=r, prior_review_sha256=digest)
    v = revocation(r, digest)
    v["reason"] = ""
    with pytest.raises(ValueError):
        validate_revocation(v, prior_review=r, prior_review_sha256=digest)


@pytest.mark.parametrize("prior_review", [None, [], {}, {"target_sha256": "bad"}])
def test_revocation_rejects_malformed_prior_review(prior_review):
    digest = "a" * 64
    v = revocation(review(), digest)
    with pytest.raises(ValueError):
        validate_revocation(v, prior_review=prior_review,
                            prior_review_sha256=digest)


def test_revocation_rejects_unknown_fields():
    r = review()
    digest = review_digest(r, target_sha256="a" * 64)
    v = revocation(r, digest)
    v["authority"] = "self-granted"
    with pytest.raises(ValueError):
        validate_revocation(v, prior_review=r, prior_review_sha256=digest)
