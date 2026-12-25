import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

class GitHubRunTests(unittest.TestCase):
    def run_case(self, design):
        root = str(Path(__file__).resolve().parents[1])
        with tempfile.TemporaryDirectory() as tmp:
            env = dict(os.environ, PYTHONPATH=root, VEYRA_DESIGN=design)
            p = subprocess.run([sys.executable, "-m", "research.veyra.github_run"],
                               cwd=tmp, env=env, capture_output=True, text=True)
            out = Path(tmp) / "veyra-report"
            return p.returncode, json.loads((out / "result.json").read_text()), (out / "report.md").read_text()

    def test_control(self):
        code, result, report = self.run_case("")
        self.assertEqual(code, 0)
        self.assertTrue(result["valid"])
        self.assertFalse(result["metrics"]["novel"])
        self.assertIn("Limitations", report)

    def test_invalid_json(self):
        code, result, report = self.run_case("{")
        self.assertNotEqual(code, 0)
        self.assertFalse(result["valid"])
        self.assertIn("Invalid design", report)

    def test_invalid_design(self):
        code, result, _ = self.run_case('{"nodes":[],"edges":[]}')
        self.assertNotEqual(code, 0)
        self.assertFalse(result["valid"])

if __name__ == "__main__":
    unittest.main()
