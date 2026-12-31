import copy
import json
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

from core.ufap_steward_review import (
    REVIEW_SCHEMA,
    canonical_digest,
    review_digest,
    validate_review,
    revocation_digest,
    validate_revocation,
)
from research.veyra.atelier import review_conformance


def assessment_payload():
    return {
        "state_snapshot": {
            "state_id": "state-review-009",
            "observed": ["phase"],
            "declared": ["objective_id"],
            "inferred": ["resource_trend"],
            "unknown": ["long_term_stability"],
            "unavailable": ["external_sensor"],
            "stale": ["prior_run_metric"],
        },
        "objective": {
            "objective_id": "objective-review-009",
            "statement": "Review a bounded Veyra assessment",
            "constraints": ["No external writes", "No autonomous execution"],
        },
        "authority_declaration": {
            "actor_type": "human",
            "actor_id": "steward-1",
            "approval_ref": "review-record-009",
        },
        "fource_vector": {
            "vector_id": "vector-review-009",
            "version": 1,
            "objective_id": "objective-review-009",
            "strategy": "Run bounded reference checks",
            "initial_state_id": "state-review-009",
            "resources": {"steps": 12},
            "constraints": ["offline"],
            "permitted_operations": ["simulate"],
            "completion_conditions": ["report returned"],
            "replanning_conditions": ["resource ceiling reached"],
        },
        "boundary_request": {
            "actor_id": "steward-1",
            "operation": "simulate",
            "data_scopes": ["experiment-009"],
            "resources": {"steps": 12},
        },
        "boundary_policy": {
            "allowed_actors": ["steward-1"],
            "allowed_operations": ["simulate"],
            "allowed_data_scopes": ["experiment-009"],
            "resource_limits": {"steps": 12},
        },
        "settlement": {
            "admissibility": "allowed",
            "evidence_status": "limited",
            "limitations": ["No independent replication"],
            "unresolved": ["Independent replication"],
            "revoked": False,
            "quarantine_required": False,
        },
        "provenance_events": [
            {"event": "assessment_requested", "reference": "experiment-009"},
            {"event": "assessment_completed", "reference": "experiment-009"},
        ],
    }


def make_review(assessment):
    digest = canonical_digest(assessment)
    return {
        "schema": REVIEW_SCHEMA,
        "kind": "UFAP_STEWARD_REVIEW",
        "review_id": "review-009-a",
        "assessment_sha256": digest,
        "evidence_refs": [
            {"reference": "experiment-009/run-1", "sha256": "a" * 64}
        ],
        "limitations": [
            "No independent replication",
            "Authority declaration is unauthenticated",
        ],
        "actor_id": "steward-1",
        "decision": "HOLD",
        "rationale": "Hold pending independent replication.",
        "reviewed_at": "2026-12-30T12:00:00Z",
        "policy_ref": "LKI-REVIEW-POLICY-1",
    }


def test_review_is_bound_to_fresh_assessment_and_is_record_only():
    assessment = assessment_payload()
    review = make_review(
        __import__("research.veyra.atelier", fromlist=["assess_conformance"])
        .assess_conformance(assessment)
    )
    request = {"assessment_payload": assessment, "review_record": review}
    before = copy.deepcopy(request)
    result = review_conformance(request)
    assert result["review"]["decision"] == "HOLD"
    assert result["review_sha256"] == review_digest(
        review, assessment_sha256=result["assessment_sha256"]
    )
    assert result["review_status"] == "HUMAN_DECISION_RECORDED_IDENTITY_UNAUTHENTICATED"
    assert result["decision_effect"] == "RECORD_ONLY"
    assert result["institutional_authority_verified"] is False
    assert result["execution_authorized"] is False
    assert result["persistence_performed"] is False
    assert request == before


def test_review_rejects_assessment_substitution():
    assessment = assessment_payload()
    from research.veyra.atelier import assess_conformance
    report = assess_conformance(assessment)
    review = make_review(report)
    assessment["objective"]["statement"] = "Substituted objective"
    with pytest.raises(ValueError, match="does not bind"):
        review_conformance({"assessment_payload": assessment, "review_record": review})


@pytest.mark.parametrize("field,value", [
    ("actor_id", ""),
    ("decision", "EXECUTE"),
    ("decision", []),
    ("rationale", ""),
    ("policy_ref", ""),
    ("reviewed_at", "tomorrow"),
    ("evidence_refs", [{"reference": "x", "sha256": "bad"}]),
    ("limitations", [""]),
])
def test_review_rejects_malformed_fields(field, value):
    from research.veyra.atelier import assess_conformance
    report = assess_conformance(assessment_payload())
    review = make_review(report)
    review[field] = value
    with pytest.raises(ValueError):
        validate_review(review, assessment_sha256=canonical_digest(report))


def test_review_rejects_extra_fields_and_duplicate_evidence_refs():
    from research.veyra.atelier import assess_conformance
    report = assess_conformance(assessment_payload())
    review = make_review(report)
    review["execution_authorized"] = True
    with pytest.raises(ValueError):
        validate_review(review, assessment_sha256=canonical_digest(report))
    review = make_review(report)
    review["evidence_refs"] *= 2
    with pytest.raises(ValueError, match="Duplicate"):
        validate_review(review, assessment_sha256=canonical_digest(report))


def test_review_request_is_size_bounded():
    from research.veyra.atelier import assess_conformance
    report = assess_conformance(assessment_payload())
    review = make_review(report)
    review["rationale"] = "x" * 4000
    request = {"assessment_payload": assessment_payload(), "review_record": review}
    # A structurally valid review is still rejected when the whole request is oversized.
    request["review_record"]["evidence_refs"] = [
        {"reference": f"evidence-{index}-" + ("x" * 1024), "sha256": f"{index:064x}"}
        for index in range(128)
    ]
    request["review_record"]["limitations"] = ["x" * 2000 for _ in range(128)]
    with pytest.raises(ValueError, match="256 KiB"):
        review_conformance(request)


def test_json_schema_matches_review_contract():
    schema_path = Path("schemas/ufap_steward_review.v1.schema.json")
    schema = json.loads(schema_path.read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    from research.veyra.atelier import assess_conformance
    report = assess_conformance(assessment_payload())
    review = make_review(report)
    assert not list(Draft202012Validator(schema).iter_errors(review))
    review["unexpected"] = True
    assert list(Draft202012Validator(schema).iter_errors(review))


def test_revocation_binds_exact_review_without_mutating_it():
    from research.veyra.atelier import assess_conformance
    report = assess_conformance(assessment_payload())
    review = make_review(report)
    review_sha = review_digest(review, assessment_sha256=canonical_digest(report))
    revocation = {
        "schema": "UFAP_STEWARD_REVOCATION_V1",
        "kind": "UFAP_STEWARD_REVOCATION",
        "revocation_id": "revocation-009-a",
        "prior_review_sha256": review_sha,
        "actor_id": "steward-1",
        "reason": "The evidence record was superseded.",
        "revoked_at": "2026-12-30T13:00:00Z",
        "policy_ref": "LKI-REVIEW-POLICY-1",
    }
    original = copy.deepcopy(review)
    validate_revocation(
        revocation, prior_review=review,
        assessment_sha256=canonical_digest(report),
    )
    assert len(revocation_digest(
        revocation, prior_review=review,
        assessment_sha256=canonical_digest(report),
    )) == 64
    assert review == original
    altered = dict(revocation, prior_review_sha256="f" * 64)
    with pytest.raises(ValueError, match="does not bind"):
        validate_revocation(
            altered, prior_review=review,
            assessment_sha256=canonical_digest(report),
        )


def test_revocation_schema_is_strict():
    schema_path = Path("schemas/ufap_steward_revocation.v1.schema.json")
    schema = json.loads(schema_path.read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    record = {
        "schema": "UFAP_STEWARD_REVOCATION_V1",
        "kind": "UFAP_STEWARD_REVOCATION",
        "revocation_id": "revocation-009-a",
        "prior_review_sha256": "a" * 64,
        "actor_id": "steward-1",
        "reason": "Evidence superseded.",
        "revoked_at": "2026-12-30T13:00:00Z",
        "policy_ref": "LKI-REVIEW-POLICY-1",
    }
    assert not list(Draft202012Validator(schema).iter_errors(record))
    record["execution_authorized"] = True
    assert list(Draft202012Validator(schema).iter_errors(record))
