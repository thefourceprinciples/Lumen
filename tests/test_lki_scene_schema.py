import json
import subprocess
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator


ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "schemas" / "lki_scene.v1.schema.json"


def valid_scene():
    return {
        "schema_version": "LKI_SCENE_V1",
        "scene_id": "VEYRA-009-CYCLE-001",
        "created_at": "2026-12-30T20:00:00Z",
        "title": "Veyra Experiment 009 — Cycle 1",
        "domain": "veyra",
        "reality_status": "computational_model",
        "spatial_reference": {"coordinate_system": "grid", "units": "synthetic_cell"},
        "temporal_model": {"model": "discrete_steps", "time_basis": "model_time", "step_unit": "cycle"},
        "entities": [{
            "entity_id": "world-cell-0-0",
            "entity_type": "environment",
            "label": "Upper shelf cell",
            "epistemic_status": "simulated",
            "uncertainty": {"level": "not_assessed", "description": "Model state; not a physical observation."},
            "provenance_refs": ["VEYRA-009-RUN-001"],
            "geometry": {"representation": "grid_cell", "transform": {"position": [0, 0, 0]}}
        }],
        "relations": [],
        "provenance": [{
            "artifact_id": "VEYRA-009-RUN-001",
            "role": "simulation_output",
            "artifact_kind": "simulation_state"
        }],
        "limitations": ["Synthetic model units are not calibrated physical measurements."],
        "presentation": {
            "scientific": {
                "enabled": True, "epistemic_overlay": True, "source_inspection": True,
                "uncertainty_visible": True, "data_overlay": True
            },
            "immersive": {
                "enabled": True, "epistemic_overlay": True, "source_inspection": True,
                "uncertainty_visible": True, "visual_style": "naturalistic"
            }
        },
        "domain_data": {"experiment_id": "009", "cycle": 1}
    }


class LkiSceneSchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(cls.schema)
        cls.validator = Draft202012Validator(cls.schema)

    def test_hoshi_bridge_projection_conforms_to_lki_scene_v1(self):
        payload = {
            "contract": "HOSHI_GARDEN_SCENE_BRIDGE_V1",
            "authority": "visualization_only",
            "source": {
                "system": "hoshi-engine",
                "mode": "backend_live",
                "generated_at": "2026-12-31T03:45:00Z"
            },
            "records": [
                {
                    "source_ref": {"system": "hoshi-engine", "local_id": "FR-TEST-001"},
                    "label": "Coastal Ecosystem Research",
                    "plot": "ALMANAC::ZONE-200::RESEARCH",
                    "lifecycle_stage": "rooted",
                    "invariant": "A schema fixture, not a factual claim."
                },
                {
                    "source_ref": {"system": "hoshi-engine", "local_id": "FR-TEST-002"},
                    "label": "Governance Record",
                    "plot": "ALMANAC::ZONE-300::GOVERNANCE",
                    "lifecycle_stage": "quarantined",
                    "invariant": "A second schema fixture."
                }
            ],
            "relationships": {
                "availability": "available",
                "items": [
                    {
                        "relationship_id": "rel-test-001",
                        "source_local_id": "FR-TEST-001",
                        "target_local_id": "FR-TEST-002",
                        "relation_type": "supports",
                        "description": "Unreviewed fixture relationship.",
                        "review_state": "unreviewed",
                        "evidence_refs": ["fixture:evidence-1"],
                        "provenance": {"origin": "test"}
                    }
                ]
            },
            "limitations": ["Fixture only."]
        }
        completed = subprocess.run(
            ["node", str(ROOT / "tests" / "garden_scene_schema_bridge.mjs"), json.dumps(payload)],
            check=True, capture_output=True, text=True, cwd=ROOT, timeout=15
        )
        scene = json.loads(completed.stdout)
        errors = list(self.validator.iter_errors(scene))
        self.assertEqual([(list(error.absolute_path), error.message) for error in errors], [])
        self.assertTrue(scene["domain_data"]["source_local_identity_only"])
        self.assertEqual(scene["domain_data"]["relationship_availability"], "available")
        explicit = [edge for edge in scene["relations"] if edge["relation_id"] == "hoshi-edge:72-65-6c-2d-74-65-73-74-2d-30-30-31"]
        self.assertEqual(len(explicit), 1)
        self.assertEqual(explicit[0]["epistemic_status"], "unknown")
        self.assertTrue(any("not canonical LKI record identities" in item for item in scene["limitations"]))

    def test_hoshi_bridge_rejects_relationships_with_unknown_endpoints(self):
        payload = {
            "contract": "HOSHI_GARDEN_SCENE_BRIDGE_V1",
            "authority": "visualization_only",
            "source": {"system": "hoshi-engine", "mode": "backend_live", "generated_at": "2026-12-31T03:45:00Z"},
            "records": [{
                "source_ref": {"system": "hoshi-engine", "local_id": "FR-TEST-001"},
                "label": "Only record", "plot": "Plot A", "lifecycle_stage": "rooted", "invariant": ""
            }],
            "relationships": {
                "availability": "available",
                "items": [{
                    "relationship_id": "rel-invalid",
                    "source_local_id": "FR-TEST-001",
                    "target_local_id": "MISSING",
                    "relation_type": "related",
                    "review_state": "unreviewed",
                    "evidence_refs": []
                }]
            },
            "limitations": []
        }
        completed = subprocess.run(
            ["node", str(ROOT / "tests" / "garden_scene_schema_bridge.mjs"), json.dumps(payload)],
            capture_output=True, text=True, cwd=ROOT, timeout=15
        )
        self.assertNotEqual(completed.returncode, 0)
        self.assertIn("unresolved endpoint", completed.stderr)

    def test_valid_veyra_scene(self):
        self.assertEqual(list(self.validator.iter_errors(valid_scene())), [])

    def test_rejects_missing_entity_provenance(self):
        scene = valid_scene()
        scene["entities"][0]["provenance_refs"] = []
        self.assertTrue(list(self.validator.iter_errors(scene)))

    def test_rejects_immersive_profile_without_epistemic_overlay(self):
        scene = valid_scene()
        scene["presentation"]["immersive"]["epistemic_overlay"] = False
        self.assertTrue(list(self.validator.iter_errors(scene)))

    def test_rejects_unknown_top_level_fields(self):
        scene = valid_scene()
        scene["renderer_truth_score"] = 1.0
        self.assertTrue(list(self.validator.iter_errors(scene)))

    def test_rejects_veyra_scene_mislabeled_as_physical(self):
        scene = valid_scene()
        scene["reality_status"] = "physical_observation"
        self.assertTrue(list(self.validator.iter_errors(scene)))


if __name__ == "__main__":
    unittest.main()
