import unittest
from research.veyra.engine import seeds
from research.veyra.experiment_010 import digest, dissolve, reconstitute, run_experiment


class ResidualUniverseTests(unittest.TestCase):
    def setUp(self):
        self.org = seeds()["Sunweft"]

    def test_control(self):
        r = run_experiment(self.org, [])
        self.assertTrue(r["residual_valid"])
        self.assertTrue(r["exact_structural_recovery"])
        self.assertEqual(r, run_experiment(self.org, []))
        h = r.pop("result_sha256")
        self.assertEqual(h, digest(r))

    def test_partial(self):
        r = run_experiment(self.org, ["m"])
        self.assertTrue(r["residual_valid"])
        self.assertFalse(r["exact_structural_recovery"])
        self.assertEqual(r["recovered_node_count"], 2)

    def test_anchor_loss(self):
        r = run_experiment(self.org, ["a"])
        self.assertFalse(r["residual_valid"])
        self.assertFalse(r["exact_structural_recovery"])
        self.assertIn("no anchor", r["residual_errors"])

    def test_total_loss(self):
        r = run_experiment(self.org, ["a", "m", "s"])
        self.assertFalse(r["residual_valid"])
        self.assertEqual(r["recovered_node_count"], 0)

    def test_unknown_and_duplicate(self):
        for ids in (["missing"], ["a", "a"], "a", [1]):
            with self.subTest(ids=ids), self.assertRaises(ValueError):
                dissolve(self.org, ids)

    def test_order_independence(self):
        a = dissolve(self.org, ["m", "s"])
        b = dissolve(self.org, ["s", "m"])
        self.assertEqual(a, b)

    def test_residual_only(self):
        record = dissolve(self.org, ["m"])
        candidate, errors = reconstitute(record["residual"])
        self.assertEqual(errors, [])
        self.assertNotIn("m", [n.id for n in candidate.nodes])
        self.assertEqual(digest(record["residual"]), record["residual_sha256"])


if __name__ == "__main__":
    unittest.main()
