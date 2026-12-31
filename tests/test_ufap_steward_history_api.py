from fastapi.testclient import TestClient

from api import server
from core.ufap_steward_review import canonical_digest
from research.veyra.atelier import assess_conformance


def _assessment_payload():
    return {
        "state_snapshot": {
            "state_id": "state-api-1",
            "observed": ["phase"],
            "declared": ["objective_id"],
            "inferred": ["resource_trend"],
            "unknown": ["long_term_stability"],
            "unavailable": ["external_sensor"],
            "stale": ["prior_metric"],
        },
        "objective": {
            "objective_id": "objective-api-1",
            "statement": "Test durable steward history",
            "constraints": ["No external writes"],
        },
        "authority_declaration": {
            "actor_type": "human",
            "actor_id": "steward-api",
            "approval_ref": "approval-api-1",
        },
        "fource_vector": {
            "vector_id": "vector-api-1",
            "version": 1,
            "objective_id": "objective-api-1",
            "strategy": "Run bounded reference checks",
            "initial_state_id": "state-api-1",
            "resources": {"steps": 10},
            "constraints": ["offline"],
            "permitted_operations": ["simulate"],
            "completion_conditions": ["report returned"],
            "replanning_conditions": ["limit reached"],
        },
        "boundary_request": {
            "actor_id": "steward-api",
            "operation": "simulate",
            "data_scopes": ["experiment-api-1"],
            "resources": {"steps": 10},
        },
        "boundary_policy": {
            "allowed_actors": ["steward-api"],
            "allowed_operations": ["simulate"],
            "allowed_data_scopes": ["experiment-api-1"],
            "resource_limits": {"steps": 10},
        },
        "settlement": {
            "admissibility": "allowed",
            "evidence_status": "limited",
            "limitations": ["No independent replication"],
            "unresolved": ["Independent replication"],
            "revoked": False,
            "quarantine_required": False,
        },
        "provenance_events": [{"event": "assessment", "reference": "experiment-api-1"}],
    }


def test_review_commit_history_and_revocation_routes(monkeypatch, tmp_path):
    monkeypatch.setattr(server, "DB_PATH", str(tmp_path / "api-steward.sqlite"))
    monkeypatch.setenv("LUMEN_API_TOKEN", "test-runtime-token")
    client = TestClient(server.app)

    assessment_payload = _assessment_payload()
    report = assess_conformance(assessment_payload)
    review_record = {
        "schema": "UFAP_STEWARD_REVIEW_V1",
        "kind": "UFAP_STEWARD_REVIEW",
        "review_id": "api-review-1",
        "assessment_sha256": canonical_digest(report),
        "evidence_refs": [
            {"reference": "experiment-api-1/run-1", "sha256": "d" * 64}
        ],
        "limitations": ["No independent replication"],
        "actor_id": "steward-api",
        "decision": "HOLD",
        "rationale": "Hold pending replication.",
        "reviewed_at": "2026-12-30T12:00:00Z",
        "policy_ref": "LKI-REVIEW-POLICY-1",
    }
    headers = {"Authorization": "Bearer test-runtime-token"}
    committed = client.post(
        "/atelier/veyra/review/commit",
        json={"assessment_payload": assessment_payload, "review_record": review_record},
        headers=headers,
    )
    assert committed.status_code == 200, committed.text
    review_sha = committed.json()["review_sha256"]
    assert committed.json()["execution_authorized"] is False

    history = client.get("/atelier/veyra/review/history", headers=headers)
    assert history.status_code == 200
    assert history.json()["integrity_verified"] is True
    assert history.json()["reviews"][0]["standing"] == "CURRENT"

    revocation = {
        "schema": "UFAP_STEWARD_REVOCATION_V1",
        "kind": "UFAP_STEWARD_REVOCATION",
        "revocation_id": "api-revocation-1",
        "prior_review_sha256": review_sha,
        "actor_id": "steward-api",
        "reason": "Evidence was superseded.",
        "revoked_at": "2026-12-30T13:00:00Z",
        "policy_ref": "LKI-REVIEW-POLICY-1",
    }
    revoked = client.post(
        "/atelier/veyra/review/revoke",
        json={"revocation_record": revocation},
        headers=headers,
    )
    assert revoked.status_code == 200, revoked.text
    assert revoked.json()["execution_authorized"] is False
    final_history = client.get("/atelier/veyra/review/history", headers=headers)
    assert final_history.json()["reviews"][0]["standing"] == "REVOKED"
    assert len(final_history.json()["events"]) == 2
