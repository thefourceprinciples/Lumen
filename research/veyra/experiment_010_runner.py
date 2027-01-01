"""GitHub Actions entry point for Veyra Experiment 010."""
import hashlib
import json
from pathlib import Path

from .engine import seeds
from .experiment_010 import digest, run_experiment

DEFAULT_CONFIG = {"seed": "Sunweft", "removed_ids": []}
MAX_INPUT_CHARS = 20000


def _reject_constant(value):
    raise ValueError("Non-finite JSON number is not permitted: " + value)


def _unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate JSON key: " + key)
        result[key] = value
    return result


def parse_config(raw):
    """Parse a bounded, strict experiment configuration."""
    if not isinstance(raw, str):
        raise ValueError("Configuration must be text")
    if len(raw) > MAX_INPUT_CHARS:
        raise ValueError("Configuration exceeds 20000 characters")
    if not raw.strip():
        config = dict(DEFAULT_CONFIG)
    else:
        config = json.loads(
            raw,
            parse_constant=_reject_constant,
            object_pairs_hook=_unique_object,
        )
    if not isinstance(config, dict):
        raise ValueError("Configuration must be a JSON object")
    if set(config) != {"seed", "removed_ids"}:
        raise ValueError("Configuration keys must be exactly: seed, removed_ids")
    if not isinstance(config["seed"], str) or config["seed"] not in seeds():
        raise ValueError("seed must be one of: " + ", ".join(sorted(seeds())))
    removed = config["removed_ids"]
    if not isinstance(removed, list) or any(not isinstance(item, str) for item in removed):
        raise ValueError("removed_ids must be a JSON array of node ID strings")
    if len(set(removed)) != len(removed):
        raise ValueError("removed_ids must not contain duplicates")
    return {"seed": config["seed"], "removed_ids": removed}


def execute(raw):
    config = parse_config(raw)
    canonical_config = json.dumps(
        config, sort_keys=True, separators=(",", ":"), allow_nan=False
    )
    result = run_experiment(seeds()[config["seed"]], config["removed_ids"])
    artifact = {
        "execution": {
            "config": config,
            "config_sha256": hashlib.sha256(canonical_config.encode("utf-8")).hexdigest(),
            "seed_structure_sha256": result["dissolution"]["original_sha256"],
        },
        "experiment_result": result,
    }
    artifact["artifact_sha256"] = digest(artifact)
    return artifact


def main():
    import os

    output = Path("veyra-report")
    output.mkdir(exist_ok=True)
    raw = os.environ.get("VEYRA_EXPERIMENT_010", "")
    try:
        artifact = execute(raw)
        valid = True
        report = artifact["experiment_result"]
        execution = artifact["execution"]
        lines = [
            "# Veyra Experiment 010 — The Residual Universe",
            "",
            "Status: exploratory structural experiment; not a physical cosmology model.",
            "",
            "## Configuration",
            "",
            "- Seed: " + execution["config"]["seed"],
            "- Removed node IDs: " + (", ".join(execution["config"]["removed_ids"]) or "(none; control)"),
            "- Configuration SHA-256: " + execution["config_sha256"],
            "- Original structure SHA-256: " + execution["seed_structure_sha256"],
            "",
            "## Results",
            "",
            "- Residual valid: " + str(report["residual_valid"]),
            "- Exact structural recovery: " + str(report["exact_structural_recovery"]),
            "- Recovered node count: " + str(report["recovered_node_count"]),
            "- Residual SHA-256: " + report["dissolution"]["residual_sha256"],
            "- Result SHA-256: " + report["result_sha256"],
            "- Artifact SHA-256: " + artifact["artifact_sha256"],
            "",
            "## Validation errors",
            "",
        ]
        lines += ["- " + item for item in report["residual_errors"]] or ["- None"]
        lines += ["", "## Limitations", ""] + ["- " + item for item in report["limitations"]]
    except (ValueError, TypeError, KeyError) as exc:
        valid = False
        artifact = {
            "valid": False,
            "errors": [str(exc)],
            "input_sha256": hashlib.sha256(raw.encode("utf-8")).hexdigest(),
        }
        lines = [
            "# Veyra Experiment 010 — Invalid configuration",
            "",
            "- Error: " + str(exc),
            "- Input SHA-256: " + artifact["input_sha256"],
            "",
            "No experiment was executed.",
        ]
    (output / "result.json").write_text(
        json.dumps(artifact, indent=2, sort_keys=True, allow_nan=False) + "\n",
        encoding="utf-8",
    )
    (output / "report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("Veyra Experiment 010 report written to veyra-report/")
    return 0 if valid else 1


if __name__ == "__main__":
    raise SystemExit(main())
