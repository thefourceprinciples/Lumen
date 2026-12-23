import copy

from core.cmi import (
    canonical_proposal_sha256,
    validate_cmi_decision,
    validate_cmi_proposal,
)


def valid_proposal():
    return {
        "schema_version": "CMI_PROPOSAL_V1",
        "proposal_id": "proposal-rci-001",
        "created_at": "2026-12-22T12:00:00Z",
        "mechanism": {"mechanism_id": "RCI", "version": "0.1.0"},
        "origin": {
            "system": "Lumen",
            "component": "experimental.rci",
            "record_refs": ["ledger:delta-001"],
        },
        "scope": {
            "target": "candidate-state:001",
            "requested_action": "propose",
            "authority_boundary": "NON_SOVEREIGN",
            "domains": ["research"],
        },
        "inputs": [{
            "input_id": "input-1",
            "kind": "state_snapshot",
            "reference": "ledger:delta-001",
            "trust_status": "unverified",
        }],
        "operations": [{
            "operation_id": "operation-1",
            "action": "observe",
            "target_ref": "candidate-state:001",
            "payload": {"summary": "propose a cross-process integration hypothesis"},
        }],
        "evidence_refs": ["evidence:record-001"],
        "resource_budget": {"max_steps": 10, "max_bytes": 4096, "timeout_ms": 1000},
        "risk": {"level": "low", "reversible": True, "external_side_effects": False},
        "idempotency_key": "rci:proposal:001",
    }


def valid_decision(proposal):
    return {
        "schema_version": "CMI_DECISION_V1",
        "decision_id": "decision-001",
        "proposal_id": proposal["proposal_id"],
        "proposal_sha256": canonical_proposal_sha256(proposal),
        "created_at": "2026-12-22T12:01:00Z",
        "decision": "ACCEPT_PROPOSAL",
        "accepted_scope": "propose",
        "authority_boundary": "BOUNDED_NON_DELEGABLE_NON_SOVEREIGN",
        "issued_by": {"system": "Lumen", "component": "cmi_gate"},
        "reasons": ["Schema and scope checks passed."],
        "obstructions": [],
        "ledger_ref": "ledger:decision-001",
    }


def test_valid_cmi_proposal_and_bound_decision():
    proposal = valid_proposal()
    assert validate_cmi_proposal(proposal) == []
    assert validate_cmi_decision(valid_decision(proposal), proposal) == []


def test_proposal_cannot_smuggle_operation_above_requested_scope():
    proposal = valid_proposal()
    proposal["scope"]["requested_action"] = "observe"
    proposal["operations"][0]["action"] = "propose_integration"
    errors = validate_cmi_proposal(proposal)
    assert any(error.startswith("OPERATION_EXCEEDS_REQUESTED_SCOPE") for error in errors)


def test_decision_cannot_grant_more_authority_than_requested():
    proposal = valid_proposal()
    decision = valid_decision(proposal)
    decision["accepted_scope"] = "write_candidate"
    assert "DECISION_SCOPE_EXCEEDS_PROPOSAL_REQUEST" in validate_cmi_decision(decision, proposal)


def test_high_risk_proposal_is_limited_to_observation():
    proposal = valid_proposal()
    proposal["risk"]["level"] = "high"
    decision = valid_decision(proposal)
    decision["accepted_scope"] = "propose"
    assert "HIGH_OR_UNKNOWN_RISK_LIMITED_TO_OBSERVATION" in validate_cmi_decision(decision, proposal)


def test_decision_must_match_exact_proposal_digest():
    proposal = valid_proposal()
    decision = valid_decision(proposal)
    decision["proposal_sha256"] = "0" * 64
    assert "DECISION_PROPOSAL_DIGEST_MISMATCH" in validate_cmi_decision(decision, proposal)


def test_nonaccepted_decision_cannot_carry_authority():
    proposal = valid_proposal()
    decision = valid_decision(proposal)
    decision["decision"] = "QUARANTINE"
    decision["accepted_scope"] = "observe"
    assert "NON_ACCEPTED_DECISION_MUST_HAVE_NO_AUTHORITY" in validate_cmi_decision(decision, proposal)


def test_nonfinite_payload_is_rejected_as_noncanonical():
    proposal = valid_proposal()
    proposal["operations"][0]["payload"]["invalid"] = float("nan")
    assert validate_cmi_proposal(proposal) == ["CMI_PROPOSAL_NOT_CANONICAL_JSON"]


def test_unknown_fields_and_external_side_effects_are_rejected():
    proposal = valid_proposal()
    proposal["unrecognized_authority"] = True
    assert validate_cmi_proposal(proposal)
    proposal = valid_proposal()
    proposal["risk"]["external_side_effects"] = True
    assert validate_cmi_proposal(proposal)
