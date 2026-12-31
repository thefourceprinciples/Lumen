import copy
import unittest

from fastapi.testclient import TestClient

from api.server import app
from research.veyra.atelier import assess_conformance, example, run_design


def conformance_payload():
    return {
        "state_snapshot": {
            "state_id": "state-009",
            "observed": ["phase"],
            "declared": ["objective_id"],
            "inferred": ["resource_trend"],
            "unknown": ["long_term_stability"],
            "unavailable": ["external_sensor"],
            "stale": ["prior_run_metric"],
        },
        "objective": {
            "objective_id": "objective-009",
            "statement": "Assess one bounded Veyra design",
            "constraints": ["No external writes", "No autonomous execution"],
        },
        "authority_declaration": {
            "actor_type": "human",
            "actor_id": "steward-1",
            "approval_ref": "review-record-009",
        },
        "fource_vector": {
            "vector_id": "vector-009",
            "version": 1,
            "objective_id": "objective-009",
            "strategy": "Run a bounded reference assessment",
            "initial_state_id": "state-009",
            "resources": {"steps": 12},
            "constraints": ["offline"],
            "permitted_operations": ["simulate"],
            "completion_conditions": ["metrics returned"],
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
            "evidence_status": "not_supplied",
            "limitations": [],
            "unresolved": ["independent replication"],
            "revoked": False,
            "quarantine_required": False,
        },
        "provenance_events": [
            {"event": "assessment_requested", "reference": "experiment-009"},
            {"event": "reference_checks_completed", "reference": "experiment-009"},
        ],
    }


class AtelierTests(unittest.TestCase):
    def test_control(self):
        result = run_design(example())
        self.assertTrue(result["valid"])
        self.assertFalse(result["metrics"]["novel"])
        self.assertEqual(result, run_design(example()))

    def test_invalid(self):
        data = example()
        data["nodes"][0]["cell"] = [3, 0]
        self.assertFalse(run_design(data)["valid"])

    def test_bounds(self):
        for cycles in (0, 13, True):
            data = example()
            data["cycles"] = cycles
            with self.assertRaises(ValueError):
                run_design(data)
        with self.assertRaises(ValueError):
            run_design({"nodes": [], "edges": []})

    def test_conformance_runs_selected_checks_without_authorizing_execution(self):
        payload = conformance_payload()
        original = copy.deepcopy(payload)
        result = assess_conformance(payload)
        self.assertEqual(result["status"], "REFERENCE_CHECKS_PASSED_AUTHORITY_UNVERIFIED")
        self.assertFalse(result["execution_authorized"])
        self.assertFalse(result["persistence_performed"])
        self.assertEqual(result["authority_status"], "DECLARATION_UNAUTHENTICATED")
        self.assertEqual(result["checks"]["E4"]["disposition"], "HOLD_FOR_REVIEW")
        self.assertTrue(result["checks"]["provenance"]["valid"])
        self.assertEqual(payload, original)

    def test_conformance_rejects_cross_layer_identity_mismatch(self):
        payload = conformance_payload()
        payload["boundary_request"]["actor_id"] = "different-actor"
        with self.assertRaises(ValueError):
            assess_conformance(payload)

    def test_conformance_reports_boundary_violation_without_authorizing(self):
        payload = conformance_payload()
        payload["boundary_request"]["resources"]["steps"] = 13
        result = assess_conformance(payload)
        self.assertEqual(result["status"], "NONCONFORMANT")
        self.assertEqual(result["checks"]["H3"]["status"], "BLOCKED")
        self.assertFalse(result["execution_authorized"])

    def test_conformance_reports_world_spec_schema_failure(self):
        payload = conformance_payload()
        payload["world_spec"] = {"spec_id": "invalid"}
        result = assess_conformance(payload)
        self.assertEqual(result["status"], "NONCONFORMANT")
        self.assertFalse(result["checks"]["E3"]["valid"])

    def test_conformance_bounds_payload_and_provenance_event_count(self):
        payload = conformance_payload()
        payload["provenance_events"] = [{"event": "x"}] * 129
        with self.assertRaises(ValueError):
            assess_conformance(payload)
        payload = conformance_payload()
        payload["objective"]["statement"] = "x" * (262144 + 1)
        with self.assertRaises(ValueError):
            assess_conformance(payload)

    def test_api_endpoint_is_token_protected_and_read_only(self):
        client = TestClient(app)
        payload = conformance_payload()
        import os
        previous = os.environ.get("LUMEN_API_TOKEN")
        os.environ["LUMEN_API_TOKEN"] = "atelier-test-token"
        try:
            denied = client.post("/atelier/veyra/conformance", json=payload)
            self.assertEqual(denied.status_code, 401)
            accepted = client.post(
                "/atelier/veyra/conformance",
                json=payload,
                headers={"Authorization": "Bearer atelier-test-token"},
            )
            self.assertEqual(accepted.status_code, 200)
            self.assertFalse(accepted.json()["execution_authorized"])
            self.assertFalse(accepted.json()["persistence_performed"])
        finally:
            if previous is None:
                os.environ.pop("LUMEN_API_TOKEN", None)
            else:
                os.environ["LUMEN_API_TOKEN"] = previous


if __name__ == "__main__":
    unittest.main()
