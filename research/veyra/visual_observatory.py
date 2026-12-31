"""Read-only Veyra → LKI_SCENE_V1 adapter.

The adapter projects the deterministic synthetic engine's actual inputs and
outputs. It does not turn model output into physical observations or claims.
"""
from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import json
import math
from pathlib import Path
import re
from typing import Any

from jsonschema import Draft202012Validator, FormatChecker

from .atelier import VERSION as ATELIER_VERSION, WORLD_SPEC, run_design
from .engine import ENGINE_VERSION, PHASES, environment


ROOT = Path(__file__).resolve().parents[2]
SCHEMA_PATH = ROOT / "schemas" / "lki_scene.v1.schema.json"
SCHEMA = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
Draft202012Validator.check_schema(SCHEMA)
SCENE_VALIDATOR = Draft202012Validator(SCHEMA, format_checker=FormatChecker())

ENGINE_URI = "https://github.com/thefourceprinciples/Lumen/blob/main/research/veyra/engine.py"
ATELIER_URI = "https://github.com/thefourceprinciples/Lumen/blob/main/research/veyra/atelier.py"


def _ensure_finite(value: Any, path: str = "$") -> None:
    if isinstance(value, bool) or value is None or isinstance(value, str):
        return
    if isinstance(value, (int, float)):
        if not math.isfinite(value):
            raise ValueError(f"Non-finite numeric value at {path}")
        return
    if isinstance(value, dict):
        for key, child in value.items():
            _ensure_finite(child, f"{path}.{key}")
        return
    if isinstance(value, (list, tuple)):
        for index, child in enumerate(value):
            _ensure_finite(child, f"{path}[{index}]")
        return
    raise ValueError(f"Non-JSON value at {path}: {type(value).__name__}")


def _canonical_digest(value: dict[str, Any]) -> str:
    encoded = json.dumps(
        value, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _slug(value: str) -> str:
    slug = re.sub(r"[^A-Za-z0-9._:-]+", "-", value).strip("-")
    return slug[:64] or "node"


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def build_veyra_scene(design: dict[str, Any], created_at: str | None = None) -> dict[str, Any]:
    """Evaluate a submitted design and return a schema-validated Veyra scene."""
    result = run_design(design)
    if not result.get("valid"):
        errors = result.get("errors") or ["Design did not pass Veyra validation."]
        raise ValueError("; ".join(str(error) for error in errors))

    metrics = result["metrics"]
    _ensure_finite(metrics)
    design_digest = result["design_sha256"]
    if not re.fullmatch(r"[a-f0-9]{64}", design_digest):
        raise ValueError("Veyra returned an invalid design digest.")

    cycles = result["cycles"]
    run_envelope = {
        "design_sha256": design_digest,
        "engine_version": ENGINE_VERSION,
        "atelier_version": ATELIER_VERSION,
        "world_spec_version": WORLD_SPEC["version"],
        "cycles": cycles,
        "metrics": metrics,
    }
    run_digest = _canonical_digest(run_envelope)
    design_ref = "veyra-design:" + design_digest
    run_ref = "veyra-run:" + run_digest
    engine_ref = "veyra-engine:" + ENGINE_VERSION
    world_ref = "veyra-world-spec:" + WORLD_SPEC["spec_id"] + "@" + WORLD_SPEC["version"]

    provenance = [
        {
            "artifact_id": design_ref,
            "role": "simulation_input",
            "artifact_kind": "experiment",
            "content_sha256": design_digest,
            "version": ATELIER_VERSION,
            "notes": "Canonical normalized design digest returned by Veyra run_design."
        },
        {
            "artifact_id": run_ref,
            "role": "simulation_output",
            "artifact_kind": "simulation_state",
            "content_sha256": run_digest,
            "version": ENGINE_VERSION,
            "notes": "SHA-256 of the canonical JSON run envelope containing design digest, engine/spec versions, cycles, and deterministic metrics."
        },
        {
            "artifact_id": engine_ref,
            "role": "other",
            "artifact_kind": "document",
            "uri": ENGINE_URI,
            "version": ENGINE_VERSION,
            "notes": "Deterministic synthetic Veyra engine implementation."
        },
        {
            "artifact_id": world_ref,
            "role": "other",
            "artifact_kind": "document",
            "uri": ATELIER_URI,
            "version": WORLD_SPEC["version"],
            "notes": "Bundled Veyra world specification embedded in the Atelier adapter."
        }
    ]

    entities: list[dict[str, Any]] = []
    relations: list[dict[str, Any]] = []
    node_ids: dict[str, str] = {}

    for index, node in enumerate(design["nodes"]):
        source_id = str(node["id"])
        entity_id = f"veyra-component-{index}-{_slug(source_id)}"
        node_ids[source_id] = entity_id
        x, y = node["cell"]
        entities.append({
            "entity_id": entity_id,
            "entity_type": "component",
            "label": f"{node['kind']} · {source_id}",
            "description": "A component in the submitted synthetic Veyra design.",
            "epistemic_status": "simulated",
            "uncertainty": {
                "level": "not_assessed",
                "description": "This component belongs to a deterministic computational model; it is not a physical observation."
            },
            "provenance_refs": [design_ref, run_ref],
            "geometry": {
                "representation": "grid_cell",
                "transform": {"position": [x, y, 0], "rotation": [0, 0, 0], "scale": [1, 1, 1]}
            },
            "domain_data": {
                "component_id": source_id,
                "kind": node["kind"],
                "cell": [x, y]
            }
        })

    phase_count = 4 * cycles
    for y in range(3):
        for x in range(3):
            samples = []
            for time_index in range(phase_count):
                phase_index = time_index % len(PHASES)
                phase = PHASES[phase_index]
                samples.append({
                    "time_index": time_index,
                    "time_label": f"Cycle {time_index // 4 + 1} · {phase}",
                    "state": environment((x, y), phase_index),
                    "source_ref": run_ref
                })
            entities.append({
                "entity_id": f"veyra-cell-{x}-{y}",
                "entity_type": "environment",
                "label": f"World cell ({x}, {y})",
                "description": "Synthetic environmental state sampled from the fixed Veyra world cycle.",
                "epistemic_status": "simulated",
                "uncertainty": {
                    "level": "not_assessed",
                    "description": "Environmental values are generated by the bundled synthetic world model and are not sensor observations."
                },
                "provenance_refs": [world_ref, engine_ref, run_ref],
                "geometry": {
                    "representation": "grid_cell",
                    "transform": {"position": [x, y, 0], "rotation": [0, 0, 0], "scale": [1, 1, 1]}
                },
                "state_samples": samples,
                "domain_data": {"cell": [x, y], "row_elevation": [75, 50, 15][y]}
            })

    for index, edge in enumerate(design["edges"]):
        source_id, target_id, kind = edge
        relations.append({
            "relation_id": f"veyra-edge-{index}",
            "relation_type": "supports" if kind == "support" else "transports",
            "from_entity": node_ids[source_id],
            "to_entity": node_ids[target_id],
            "directed": False,
            "epistemic_status": "simulated",
            "provenance_refs": [design_ref, run_ref]
        })

    run_samples = []
    for time_index, phase_result in enumerate(metrics["phases"]):
        run_samples.append({
            "time_index": time_index,
            "time_label": f"Cycle {time_index // 4 + 1} · {phase_result['phase']}",
            "state": {
                "energy_acquired": phase_result["energy_acquired"],
                "nutrients_acquired": phase_result["nutrients_acquired"],
                "maintenance_demand": phase_result["maintenance"],
                "maintenance_paid": phase_result["maintenance_paid"],
                "energy_stored": phase_result["energy_stored"],
                "nutrients_stored": phase_result["nutrients_stored"]
            },
            "source_ref": run_ref
        })

    entities.append({
        "entity_id": "veyra-run-summary",
        "entity_type": "experiment",
        "label": f"Veyra run · {result['name']}",
        "description": "Deterministic evaluation against the three fixed Veyra seed fixtures.",
        "epistemic_status": "simulated",
        "uncertainty": {
            "level": "not_assessed",
            "description": "Metrics describe this model run under the declared world specification; they are not independent experimental validation."
        },
        "provenance_refs": [design_ref, run_ref, engine_ref, world_ref],
        "geometry": {"representation": "none"},
        "state_samples": run_samples,
        "domain_data": {
            "name": result["name"],
            "cycles": cycles,
            "novel": metrics["novel"],
            "maintenance_fraction": metrics["maintenance_fraction"],
            "energy_acquired": metrics["energy_acquired"],
            "nutrients_acquired": metrics["nutrients_acquired"],
            "signature": metrics["signature"]
        }
    })

    timestamp = created_at or _now_iso()
    scene = {
        "schema_version": "LKI_SCENE_V1",
        "scene_id": "VEYRA-" + run_digest[:16],
        "created_at": timestamp,
        "title": "Veyra · " + result["name"],
        "description": "A deterministic synthetic ecosystem design and run, projected onto the Veyra 3×3 world grid.",
        "domain": "veyra",
        "reality_status": "computational_model",
        "spatial_reference": {
            "coordinate_system": "grid",
            "units": "cell",
            "origin_description": "Integer (x, y) coordinates in the 3×3 Veyra computational grid; not geographic coordinates."
        },
        "temporal_model": {
            "model": "discrete_steps",
            "time_basis": "model_time",
            "step_unit": "phase",
            "duration": phase_count,
            "notes": "Each cycle contains illumination, warming, inundation, and drainage phases."
        },
        "entities": entities,
        "relations": relations,
        "provenance": provenance,
        "limitations": list(result["limitations"]) + [
            "Environmental values are fixed synthetic model outputs, not physical sensor measurements.",
            "Grid placement is computational topology, not geographic location.",
            "The adapter projects deterministic outputs and does not add unimplemented organism reproduction, mortality, resource consumption, or environmental feedback."
        ],
        "presentation": {
            "scientific": {
                "enabled": True,
                "epistemic_overlay": True,
                "source_inspection": True,
                "uncertainty_visible": True,
                "data_overlay": True,
                "annotation_level": "detailed"
            },
            "immersive": {
                "enabled": True,
                "epistemic_overlay": True,
                "source_inspection": True,
                "uncertainty_visible": True,
                "visual_style": "ecological_simulation",
                "annotation_level": "standard"
            }
        },
        "domain_data": {
            "adapter": "lki-veyra-scene-adapter/1.0.0",
            "experiment_id": WORLD_SPEC["spec_id"],
            "world_spec_version": WORLD_SPEC["version"],
            "engine_version": ENGINE_VERSION,
            "atelier_version": ATELIER_VERSION,
            "cycles": cycles,
            "phase_count": phase_count,
            "design_sha256": design_digest,
            "run_sha256": run_digest,
            "metrics": metrics,
            "structural_novelty_scope": "Exact typed, cell-preserving graph signature comparison against three fixed seed fixtures only; not creative or scientific validation."
        }
    }

    _ensure_finite(scene)
    errors = sorted(
        SCENE_VALIDATOR.iter_errors(scene),
        key=lambda error: (list(map(str, error.absolute_path)), error.message)
    )
    if errors:
        detail = "; ".join(
            f"{'.'.join(map(str, error.absolute_path)) or '<root>'}: {error.message}"
            for error in errors
        )
        raise RuntimeError("Generated Veyra scene failed LKI_SCENE_V1 validation: " + detail)
    return scene
