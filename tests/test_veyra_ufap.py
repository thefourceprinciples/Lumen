import unittest

from research.veyra.ufap import assess, unassessed
from research.veyra.atelier import example, run_design


class UfapTests(unittest.TestCase):
    def test_multiplicative_score(self):
        result = assess({"O": 0.8, "E": 0.8, "H": 0.8, "X": 0.8})
        self.assertEqual(result["status"], "assessed")
        self.assertAlmostEqual(result["coherence"], 0.4096)

    def test_zero_weakest_link(self):
        result = assess({"O": 1, "E": 1, "H": 0, "X": 1})
        self.assertEqual(result["coherence"], 0.0)

    def test_unassessed_is_not_imputed(self):
        result = unassessed()
        self.assertIsNone(result["coherence"])
        self.assertIsNone(result["scores"])

    def test_rejects_missing_extra_and_nonfinite(self):
        for scores in (
            {"O": 1, "E": 1, "H": 1},
            {"O": 1, "E": 1, "H": 1, "X": 1, "other": 1},
            {"O": 1, "E": 1, "H": 1, "X": float("nan")},
            {"O": True, "E": 1, "H": 1, "X": 1},
            {"O": 1, "E": 1, "H": 1, "X": 1.1},
        ):
            with self.subTest(scores=scores):
                with self.assertRaises(ValueError):
                    assess(scores)

    def test_atelier_exposes_unassessed_ufap_and_world_spec(self):
        result = run_design(example())
        self.assertTrue(result["valid"])
        self.assertEqual(result["ufap"]["status"], "not_assessed")
        self.assertIsNone(result["ufap"]["coherence"])
        self.assertEqual(result["world_spec"]["reality_status"], "computational_model")

    def test_atelier_accepts_explicit_assessment(self):
        payload = example()
        payload["ufap_assessment"] = {"O": 0.8, "E": 0.8, "H": 0.8, "X": 0.8}
        result = run_design(payload)
        self.assertAlmostEqual(result["ufap"]["coherence"], 0.4096)


if __name__ == "__main__":
    unittest.main()
