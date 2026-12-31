import unittest

from research.veyra.ufap import assess, unassessed
from research.veyra.atelier import (
    WORLD_SPEC,
    example,
    run_design,
    validate_world_spec,
)


class UfapTests(unittest.TestCase):
    def test_multiplicative_calculation_is_not_called_verified_assessment(self):
        result = assess({"O": 0.8, "E": 0.8, "H": 0.8, "X": 0.8})
        self.assertEqual(result["status"], "calculated_unverified")
        self.assertEqual(result["assessment_status"], "unsubstantiated")
        self.assertEqual(result["evidence_status"], "not_supplied")
        self.assertAlmostEqual(result["coherence"], 0.4096)

    def test_zero_weakest_link(self):
        result = assess({"O": 1, "E": 1, "H": 0, "X": 1})
        self.assertEqual(result["coherence"], 0.0)

    def test_unassessed_is_not_imputed(self):
        result = unassessed()
        self.assertIsNone(result["coherence"])
        self.assertIsNone(result["scores"])
        self.assertEqual(result["status"], "not_assessed")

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

    def test_atelier_explicit_scores_remain_unsubstantiated(self):
        payload = example()
        payload["ufap_assessment"] = {"O": 0.8, "E": 0.8, "H": 0.8, "X": 0.8}
        result = run_design(payload)
        self.assertEqual(result["ufap"]["assessment_status"], "unsubstantiated")
        self.assertAlmostEqual(result["ufap"]["coherence"], 0.4096)

    def test_world_spec_passes_strict_schema(self):
        self.assertEqual(validate_world_spec(), [])

    def test_world_spec_rejects_empty_nested_structures(self):
        invalid = dict(WORLD_SPEC)
        invalid["ontology"] = {}
        self.assertTrue(validate_world_spec(invalid))
        invalid = dict(WORLD_SPEC)
        invalid["temporal_model"] = dict(WORLD_SPEC["temporal_model"])
        invalid["temporal_model"]["environmental_cycle"] = []
        self.assertTrue(validate_world_spec(invalid))

    def test_world_spec_records_engine_environment_coefficients(self):
        cycle = WORLD_SPEC["temporal_model"]["environmental_cycle"]
        self.assertEqual(
            [(p["water_level"], p["light"], p["temperature"], p["nutrient_concentration"]) for p in cycle],
            [(20, 80, 40, 50), (20, 90, 55, 45), (85, 65, 45, 70), (45, 55, 35, 55)],
        )


if __name__ == "__main__":
    unittest.main()
