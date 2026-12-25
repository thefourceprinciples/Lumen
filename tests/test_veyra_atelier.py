import unittest
from research.veyra.atelier import example, run_design

class AtelierTests(unittest.TestCase):
    def test_control(self):
        result = run_design(example())
        self.assertTrue(result["valid"])
        self.assertFalse(result["metrics"]["novel"])
        self.assertEqual(result, run_design(example()))

    def test_invalid(self):
        data = example()
        data["nodes"][0]["cell"] = [3, 0]
        self.assertFalse(run_design(data)["valid"])

    def test_bounds(self):
        for cycles in (0, 13, True):
            data = example()
            data["cycles"] = cycles
            with self.assertRaises(ValueError):
                run_design(data)
        with self.assertRaises(ValueError):
            run_design({"nodes": [], "edges": []})

if __name__ == "__main__":
    unittest.main()
