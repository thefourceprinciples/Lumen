"""Manually invoked GitHub Actions entry point. No network or model access."""
import json
import os
from pathlib import Path
from .atelier import example, run_design

def main():
    out = Path("veyra-report")
    out.mkdir(exist_ok=True)
    raw = os.environ.get("VEYRA_DESIGN", "").strip()
    try:
        if len(raw) > 20000:
            raise ValueError("Design JSON exceeds 20000 characters")
        design = json.loads(raw) if raw else example()
        result = run_design(design)
    except (ValueError, TypeError) as exc:
        result = {"valid": False, "errors": [str(exc)]}
        design = None
    (out / "design.json").write_text(json.dumps(design, indent=2) + "\n", encoding="utf-8")
    (out / "result.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    lines = ["# Veyra research run", "", "Deterministic simulation; not independent scientific validation.", ""]
    if result.get("valid"):
        m = result["metrics"]
        world = result["world_spec"]
        ufap = result["ufap"]
        lines += ["- Design: " + json.dumps(result["name"]),
                  "- Design SHA-256: " + result["design_sha256"],
                  "- Cycles: " + str(result["cycles"]),
                  "- World specification: " + world["spec_id"] + " v" + world["version"] + " (" + world["status"] + ")",
                  "- Reality status: " + world["reality_status"],
                  "- UFAP assessment: " + ufap["status"],
                  "- UFAP coherence: " + (str(ufap["coherence"]) if ufap["coherence"] is not None else "not assessed"),
                  "- Structurally novel relative to fixed seeds: " + str(m["novel"]),
                  "- Maintenance fraction: " + str(m["maintenance_fraction"]),
                  "- Energy acquired: " + str(m["energy_acquired"]),
                  "- Nutrients acquired: " + str(m["nutrients_acquired"]),
                  "", "## Limitations", ""]
        lines += ["- " + s for s in result["limitations"]]
    else:
        lines += ["## Invalid design", ""] + ["- " + str(e) for e in result.get("errors", [])]
    (out / "report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("Veyra report written to veyra-report/")
    return 0 if result.get("valid") else 1

if __name__ == "__main__":
    raise SystemExit(main())
