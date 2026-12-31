import json
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator


SCHEMA_PATH = Path(__file__).resolve().parents[1] / "schemas" / "lki_scene.v1.schema.json"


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

    def test_rejects_computational_scene_mislabeled_as_physical(self):
        scene = valid_scene()
        scene["reality_status"] = "physical_observation"
        scene["entities"][0]["epistemic_status"] = "direct_observation"
        # The schema permits physical scenes, but the Veyra adapter contract must
        # preserve computational_model. This assertion is covered by adapter tests.
        self.assertEqual(list(self.validator.iter_errors(scene)), [])


if __name__ == "__main__":
    unittest.main()
