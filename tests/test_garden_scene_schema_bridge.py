import json
import subprocess
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator


ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "schemas" / "lki_scene.v1.schema.json"
BRIDGE_PATH = ROOT / "tests" / "garden_scene_schema_bridge.mjs"


class GardenSceneSchemaBridgeTests(unittest.TestCase):
    def test_javascript_adapter_output_conforms_to_lki_scene_v1(self):
        payload = {
            "updated_at": "2026-12-30T20:00:00Z",
            "entries": [
                {
                    "id": "ALM-TEST-001",
                    "timestamp": "2026-12-29T10:00:00Z",
                    "source": "hoshi-autonomous",
                    "topic": "Schema bridge fixture",
                    "sha256": "a" * 64,
                    "status": "VERIFIED",
                    "synthesis": "Synthetic test fixture; not a factual claim.",
                    "witnesses": [
                        {
                            "catalog": "OpenAlex-T1",
                            "title": "Fixture witness",
                            "year": "2025",
                            "url": "https://example.org/witness"
                        }
                    ]
                },
                {
                    "id": "ALM-TEST-002",
                    "source": "civic-sweep",
                    "topic": "Quarantined fixture",
                    "status": "QUARANTINED",
                    "synthesis": "Synthetic quarantined fixture.",
                    "witnesses": []
                }
            ]
        }
        completed = subprocess.run(
            ["node", str(BRIDGE_PATH), json.dumps(payload)],
            check=True,
            capture_output=True,
            text=True,
            cwd=ROOT,
            timeout=15,
        )
        scene = json.loads(completed.stdout)
        schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        errors = list(Draft202012Validator(schema).iter_errors(scene))
        self.assertEqual(
            [(list(error.absolute_path), error.message) for error in errors],
            [],
        )


if __name__ == "__main__":
    unittest.main()
