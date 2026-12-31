import unittest

from research.veyra.ufap_conformance import (
    append_provenance,
    check_boundary,
    define_vector,
    lock_objective,
    recognize_state,
    settle,
    validate_schema,
    verify_provenance,
)


class UfapConformanceTests(unittest.TestCase):
    def test_o1_requires_all_state_classes_and_prevents_double_classification(self):
        state = {
            "state_id": "state-001",
            "observed": ["temperature"],
            "declared": ["objective"],
            "inferred": ["trend"],
            "unknown": ["cause"],
            "unavailable": ["sensor_b"],
            "stale": ["prior_reading"],
        }
        result = recognize_state(state)
        self.assertEqual(result["status"], "recognized_scope_not_completeness")
        state["unknown"].append("temperature")
        with self.assertRaises(ValueError):
            recognize_state(state)

    def test_o1_rejects_missing_classification(self):
        with self.assertRaises(ValueError):
            recognize_state({"state_id": "s", "observed": []})

    def test_o2_rejects_model_self_authorization(self):
        objective = {"objective_id": "obj-1", "statement": "Run bounded test", "constraints": ["No external writes"]}
        with self.assertRaises(PermissionError):
            lock_objective(objective, {
                "actor_type": "model", "actor_id": "lumen", "approval_ref": "proposal-1"
            })

    def test_o2_records_human_declaration_without_claiming_authentication(self):
        result = lock_objective(
            {"objective_id": "obj-1", "statement": "Run bounded test", "constraints": []},
            {"actor_type": "human", "actor_id": "steward-1", "approval_ref": "approval-9"},
        )
        self.assertEqual(result["status"], "human_approval_declared_not_authenticated")
        self.assertFalse(result["authorization_verified"])

    def test_o3_requires_versioned_bounded_vector(self):
        vector = {
            "vector_id": "vec-1", "version": 1, "objective_id": "obj-1",
            "strategy": "evaluate fixture", "initial_state_id": "state-001",
            "resources": {"steps": 20}, "constraints": ["offline"],
            "permitted_operations": ["simulate"],
            "completion_conditions": ["metrics recorded"],
            "replanning_conditions": ["resource ceiling reached"],
        }
        result = define_vector(vector)
        self.assertEqual(len(result["digest"]), 64)
        self.assertEqual(result["status"], "bounded_vector_declared_not_authorized")
        vector["resources"]["steps"] = float("inf")
        with self.assertRaises(ValueError):
            define_vector(vector)

    def test_e3_draft_2020_12_validation_and_invalid_schema_fail_closed(self):
        schema = {
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "type": "object", "required": ["id"],
            "properties": {"id": {"type": "string"}},
            "additionalProperties": False,
        }
        self.assertEqual(validate_schema({"id": "x"}, schema), [])
        self.assertTrue(validate_schema({"id": 3}, schema))
        with self.assertRaises(ValueError):
            validate_schema({}, {"type": "not-a-real-type"})

    def test_h3_blocks_actor_operation_scope_and_resource_expansion(self):
        policy = {
            "allowed_actors": ["human-1"],
            "allowed_operations": ["simulate"],
            "allowed_data_scopes": ["experiment-009"],
            "resource_limits": {"steps": 10},
        }
        base = {
            "actor_id": "human-1", "operation": "simulate",
            "data_scopes": ["experiment-009"], "resources": {"steps": 10},
        }
        self.assertEqual(check_boundary(base, policy)["status"], "WITHIN_DECLARED_BOUNDARY")
        cases = (
            {**base, "actor_id": "model"},
            {**base, "operation": "publish"},
            {**base, "data_scopes": ["private-archive"]},
            {**base, "resources": {"steps": 11}},
            {**base, "resources": {"network_calls": 1}},
        )
        for request in cases:
            with self.subTest(request=request):
                self.assertEqual(check_boundary(request, policy)["status"], "BLOCKED")

    def test_e4_never_authorizes_execution(self):
        cases = (
            ("allowed", "sufficient", [], [], "ACCEPT"),
            ("allowed", "limited", ["scope limited"], [], "ACCEPT_WITH_LIMITATIONS"),
            ("allowed", "not_supplied", [], [], "HOLD_FOR_REVIEW"),
            ("unknown", "sufficient", [], [], "HOLD_FOR_REVIEW"),
            ("denied", "sufficient", [], [], "REJECT"),
        )
        for admissibility, evidence, limits, unresolved, expected in cases:
            result = settle(admissibility, evidence, limits, unresolved)
            self.assertEqual(result["disposition"], expected)
            self.assertFalse(result["execution_authorized"])
        self.assertEqual(
            settle("allowed", "sufficient", revoked=True)["disposition"],
            "REVOKE_OR_REASSESS",
        )
        self.assertEqual(
            settle("allowed", "sufficient", quarantine_required=True)["disposition"],
            "QUARANTINE",
        )
        with self.assertRaises(ValueError):
            settle("allowed", "sufficient", quarantine_required="yes")

    def test_provenance_is_hash_linked_and_tamper_evident(self):
        first = append_provenance(None, {"event": "created"})
        second = append_provenance(first["digest"], {"event": "held"})
        self.assertTrue(verify_provenance([first, second])["valid"])
        altered = dict(first)
        altered["event"] = {"event": "rewritten"}
        self.assertFalse(verify_provenance([altered, second])["valid"])


if __name__ == "__main__":
    unittest.main()
