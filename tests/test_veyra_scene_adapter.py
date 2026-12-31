import unittest
from unittest.mock import patch

from research.veyra.atelier import example
from research.veyra.visual_observatory import build_veyra_scene


class VeyraSceneAdapterTests(unittest.TestCase):
    def test_scene_projects_actual_engine_state_and_validates_schema(self):
        scene = build_veyra_scene(example(), created_at="2026-12-31T00:00:00Z")
        self.assertEqual(scene["schema_version"], "LKI_SCENE_V1")
        self.assertEqual(scene["domain"], "veyra")
        self.assertEqual(scene["reality_status"], "computational_model")
        self.assertEqual(scene["domain_data"]["world_spec_version"], "0.3.0")
        self.assertEqual(scene["domain_data"]["engine_version"], "veyra-engine/1.1")
        self.assertEqual(len([e for e in scene["entities"] if e["entity_type"] == "environment"]), 9)
        self.assertEqual(len(scene["domain_data"]["metrics"]["phases"]), 4)
        self.assertTrue(all(e["epistemic_status"] == "simulated" for e in scene["entities"]))
        self.assertTrue(all(len(item["content_sha256"]) == 64 for item in scene["provenance"] if "content_sha256" in item))
        self.assertTrue(any("not physical sensor" in item for item in scene["limitations"]))

    def test_scene_identity_and_run_digest_are_deterministic(self):
        first = build_veyra_scene(example(), created_at="2026-12-31T00:00:00Z")
        second = build_veyra_scene(example(), created_at="2026-12-31T00:00:00Z")
        self.assertEqual(first["scene_id"], second["scene_id"])
        self.assertEqual(first["domain_data"]["run_sha256"], second["domain_data"]["run_sha256"])

    def test_invalid_design_fails_closed(self):
        with self.assertRaises(ValueError):
            build_veyra_scene({"name": "invalid", "cycles": 1, "nodes": [], "edges": []})

    def test_non_finite_environment_values_are_rejected(self):
        with patch("research.veyra.visual_observatory.environment", return_value={
            "depth": float("nan"), "light": 1, "temperature": 1, "nutrients": 1, "flow": 1
        }):
            with self.assertRaisesRegex(ValueError, "Non-finite numeric value"):
                build_veyra_scene(example())


if __name__ == "__main__":
    unittest.main()
