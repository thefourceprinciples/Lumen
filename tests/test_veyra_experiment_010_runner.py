import unittest

from research.veyra.experiment_010_runner import DEFAULT_CONFIG, execute, parse_config


class Experiment010RunnerTests(unittest.TestCase):
    def test_blank_input_uses_control(self):
        self.assertEqual(parse_config(""), DEFAULT_CONFIG)
        result = execute("")
        self.assertTrue(result["experiment_result"]["residual_valid"])
        self.assertTrue(result["experiment_result"]["exact_structural_recovery"])

    def test_explicit_partial_dissolution(self):
        config = parse_config('{"seed":"Sunweft","removed_ids":["m"]}')
        self.assertEqual(config, {"seed": "Sunweft", "removed_ids": ["m"]})
        result = execute('{"seed":"Sunweft","removed_ids":["m"]}')
        self.assertTrue(result["experiment_result"]["residual_valid"])
        self.assertFalse(result["experiment_result"]["exact_structural_recovery"])

    def test_supported_seed(self):
        self.assertEqual(
            parse_config('{"seed":"Siltbell","removed_ids":[]}')["seed"],
            "Siltbell",
        )

    def test_rejects_non_object_and_unknown_keys(self):
        for raw in ('[]', 'null', '{"seed":"Sunweft","removed_ids":[],"cycles":1}'):
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                parse_config(raw)

    def test_rejects_unknown_seed(self):
        with self.assertRaisesRegex(ValueError, "seed must be one of"):
            parse_config('{"seed":"Unknown","removed_ids":[]}')

    def test_rejects_bad_removed_ids(self):
        for raw in (
            '{"seed":"Sunweft","removed_ids":"m"}',
            '{"seed":"Sunweft","removed_ids":[1]}',
            '{"seed":"Sunweft","removed_ids":["m","m"]}',
            '{"seed":"Sunweft","removed_ids":["missing"]}',
        ):
            with self.subTest(raw=raw):
                with self.assertRaises(ValueError):
                    execute(raw)

    def test_rejects_duplicate_keys_and_non_finite_values(self):
        for raw in (
            '{"seed":"Sunweft","seed":"Siltbell","removed_ids":[]}',
            '{"seed":"Sunweft","removed_ids":[],"x":NaN}',
        ):
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                parse_config(raw)

    def test_rejects_oversized_input(self):
        with self.assertRaisesRegex(ValueError, "exceeds"):
            parse_config(" " * 20001)

    def test_artifact_digest_is_deterministic(self):
        first = execute('{"seed":"Sunweft","removed_ids":["m"]}')
        second = execute('{"seed":"Sunweft","removed_ids":["m"]}')
        self.assertEqual(first, second)


if __name__ == "__main__":
    unittest.main()
