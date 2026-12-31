import json
import subprocess
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker


ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "schemas" / "lki_scene.v1.schema.json"
BRIDGE_PATH = ROOT / "tests" / "garden_scene_schema_bridge.mjs"


class GardenSceneSchemaBridgeTests(unittest.TestCase):
    def test_hoshi_bridge_adapter_output_conforms_to_lki_scene_v1(self):
        snapshot = {
            "contract": "HOSHI_GARDEN_SCENE_BRIDGE_V1",
            "authority": "visualization_only",
            "source": {
                "system": "hoshi-engine",
                "mode": "backend_live",
                "record_scope": "sqlite_garden_records",
                "generated_at": "2026-12-31T00:00:00Z"
            },
            "records": [
                {
                    "source_ref": {"system": "hoshi-engine", "local_id": "FR-001"},
                    "label": "Coastal research",
                    "plot": "ALMANAC::ZONE-200::RESEARCH::FR-001",
                    "lifecycle_stage": "tree",
                    "invariant": "A schema fixture."
                }
            ],
            "relationships": {"availability": "unavailable", "items": None},
            "limitations": ["Test fixture only."]
        }
        completed = subprocess.run(
            ["node", str(BRIDGE_PATH), json.dumps(snapshot)],
            check=True,
            capture_output=True,
            text=True,
            cwd=ROOT,
            timeout=15
        )
        scene = json.loads(completed.stdout)
        schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        errors = list(Draft202012Validator(schema, format_checker=FormatChecker()).iter_errors(scene))
        self.assertEqual(
            [(list(error.absolute_path), error.message) for error in errors],
            []
        )


if __name__ == "__main__":
    unittest.main()
