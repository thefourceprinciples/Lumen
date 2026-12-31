"""Bounded Architect-Artisan / Veyra research adapter.

No persistence, model calls, autonomous loop, or physical validation.
"""
from dataclasses import asdict
import hashlib
import json
from pathlib import Path

from jsonschema import Draft202012Validator
from core.ufap_steward_review import canonical_digest, review_digest, validate_review
from .engine import Node, Organism, seeds, validate, evaluate
from .ufap import assess as assess_ufap, unassessed
from .ufap_conformance import (
    append_provenance,
    check_boundary,
    define_vector,
    lock_objective,
    recognize_state,
    settle,
    verify_provenance,
)

VERSION = "atelier-veyra/0.2"
WORLD_SPEC = {
    "spec_id": "VEYRA_EXPERIMENT_009",
    "version": "0.3.0",
    "title": "Bounded hybrid coastal micro-ecosystem",
    "domain": "synthetic computational ecosystem",
    "status": "draft",
    "ontology": {
        "entity_types": ["anchor", "membrane", "storage", "filament", "filter"],
        "relationships": ["support", "transport"],
        "state_properties": ["cell", "resource_storage", "environmental_phase"]
    },
    "spatial_model": {
        "type": "two-dimensional discrete grid",
        "dimensions": [3, 3],
        "coordinates": "integer (x, y), each in [0, 2]",
        "row_elevations": [75, 50, 15]
    },
    "temporal_model": {
        "type": "discrete deterministic phases",
        "phase_order": ["illumination", "warming", "inundation", "drainage"],
        "phase_count_per_cycle": 4,
        "maximum_cycles_per_atelier_run": 12,
        "environmental_cycle": [
            {"phase": "illumination", "water_level": 20, "light": 80, "temperature": 40, "nutrient_concentration": 50},
            {"phase": "warming", "water_level": 20, "light": 90, "temperature": 55, "nutrient_concentration": 45},
            {"phase": "inundation", "water_level": 85, "light": 65, "temperature": 45, "nutrient_concentration": 70},
            {"phase": "drainage", "water_level": 45, "light": 55, "temperature": 35, "nutrient_concentration": 55}
        ]
    },
    "governing_rules": [
        {"id": "support-locality", "description": "Support edges connect components in the same or orthogonally adjacent cells."},
        {"id": "transport-capacity", "description": "Transport links have shared per-phase capacity; adjacent-cell transport requires a filament."},
        {"id": "storage-bounds", "description": "Each storage chamber has bounded energy and nutrient capacity."},
        {"id": "maintenance", "description": "Maintenance demand is 0.5 synthetic energy units per component per phase; unmet demand is reported, not lethal."}
    ],
    "initial_conditions": {
        "available_seed_fixtures": ["Sunweft", "Siltbell", "Threadroot"],
        "storage_initial_state": "empty",
        "execution": "deterministic for fixed design and engine version"
    },
    "boundaries": {
        "spatial": "3x3 grid; no entities outside coordinates [0, 2]",
        "resource": "bounded per-chamber storage and per-link transport capacity",
        "intervention": "explicit submitted design; no autonomous intervention",
        "external_inputs": "fixed synthetic environmental cycle"
    },
    "observables": [
        {"id": "energy-acquired", "unit": "synthetic energy units", "method": "sum of acquired energy across phases"},
        {"id": "nutrients-acquired", "unit": "synthetic nutrient units", "method": "sum of acquired nutrients across phases"},
        {"id": "maintenance-fraction", "unit": "ratio", "method": "maintenance paid divided by maintenance demand"},
        {"id": "structural-novelty", "unit": "boolean", "method": "typed cell-preserving graph signature comparison against seed fixtures"}
    ],
    "interventions": [
        {"id": "design-substitution", "description": "Submit a bounded organism design for explicit evaluation against fixed seed fixtures."}
    ],
    "reality_status": "computational_model",
    "fource_track": "systems",
    "ufap_rubric_version": "1.0.0",
    "provenance": {"engine": "research/veyra/engine.py", "adapter": "research/veyra/atelier.py"},
    "limitations": [
        "The current engine is a synthetic model, not a physical simulation.",
        "Routing is greedy and node-ID dependent.",
        "Nutrients are acquired but not consumed.",
        "Mortality, physical flow mechanics, evolution, and organism-to-environment feedback are absent.",
        "The world specification remains draft pending experiment review."
    ]
}

_SCHEMA_PATH = Path(__file__).with_name("world_spec.schema.json")
with _SCHEMA_PATH.open(encoding="utf-8") as _schema_file:
    _WORLD_SPEC_SCHEMA = json.load(_schema_file)
Draft202012Validator.check_schema(_WORLD_SPEC_SCHEMA)
_WORLD_SPEC_VALIDATOR = Draft202012Validator(_WORLD_SPEC_SCHEMA)


def validate_world_spec(spec=None):
    """Return structural schema errors for a world specification."""
    candidate = WORLD_SPEC if spec is None else spec
    errors = sorted(
        _WORLD_SPEC_VALIDATOR.iter_errors(candidate),
        key=lambda error: (list(map(str, error.absolute_path)), error.message),
    )
    return [
        f"{'.'.join(map(str, error.absolute_path)) or '<root>'}: {error.message}"
        for error in errors
    ]



def example():
    org = seeds()["Sunweft"]
    return {"name": "Sunweft control", "cycles": 1,
            "nodes": [asdict(n) for n in org.nodes], "edges": list(org.edges)}


def run_design(payload):
    """Evaluate one explicit design against fixed seed references; never write state."""
    if not isinstance(payload, dict):
        raise ValueError("Design must be an object")
    spec_errors = validate_world_spec()
    if spec_errors:
        raise RuntimeError("Bundled Veyra world specification is invalid: " + "; ".join(spec_errors))
    name = payload.get("name", "Untitled")
    if not isinstance(name, str) or not name.strip() or len(name) > 100:
        raise ValueError("Name must be 1–100 characters")
    cycles = payload.get("cycles", 1)
    if type(cycles) is not int or not 1 <= cycles <= 12:
        raise ValueError("Cycles must be an integer from 1 to 12")
    raw = payload.get("nodes")
    edges = payload.get("edges")
    if not isinstance(raw, list) or not 1 <= len(raw) <= 8:
        raise ValueError("Design requires 1–8 nodes")
    if not isinstance(edges, list) or len(edges) > 56:
        raise ValueError("Design requires at most 56 edges")
    nodes = []
    for n in raw:
        if not isinstance(n, dict):
            raise ValueError("Each node must be an object")
        ident, kind, cell = n.get("id"), n.get("kind"), n.get("cell")
        if not isinstance(ident, str) or not ident or len(ident) > 64 or not isinstance(kind, str):
            raise ValueError("Invalid node ID or kind")
        if not isinstance(cell, (list, tuple)) or len(cell) != 2 or any(type(v) is not int for v in cell):
            raise ValueError("Cell must contain two integers")
        nodes.append(Node(ident, kind, tuple(cell)))
    normalized_edges = []
    for e in edges:
        if not isinstance(e, (list, tuple)) or len(e) != 3 or any(not isinstance(v, str) for v in e):
            raise ValueError("Each edge must be [source, target, kind]")
        normalized_edges.append(tuple(e))
    org = Organism(tuple(nodes), tuple(normalized_edges))
    errors = validate(org)
    if errors:
        return {"version": VERSION, "name": name, "valid": False, "errors": errors}
    normalized = {"name": name, "cycles": cycles, "nodes": [asdict(n) for n in nodes], "edges": normalized_edges}
    digest = hashlib.sha256(json.dumps(normalized, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
    metrics = evaluate(org, tuple(seeds().values()), cycles)
    raw_ufap = payload.get("ufap_assessment")
    ufap = assess_ufap(raw_ufap) if raw_ufap is not None else unassessed()
    return {
        "version": VERSION,
        "name": name,
        "valid": True,
        "design_sha256": digest,
        "cycles": cycles,
        "reference": "three fixed Veyra seed fixtures",
        "world_spec": WORLD_SPEC,
        "ufap": ufap,
        "metrics": metrics,
        "limitations": WORLD_SPEC["limitations"] + [
            "Structural novelty is not creative or scientific validation.",
            "The deterministic metrics are descriptive, not independent scientific review.",
            "No held-out experiment or independent replication has been performed."
        ]
    }


def assess_conformance(payload):
    """Run selected UFAP reference checks without executing or persisting anything.

    O2 identity and H3 policy authenticity remain explicitly unverified. The
    result is an assessment report, never an execution authorization.
    """
    required = {
        "state_snapshot", "objective", "authority_declaration", "fource_vector",
        "boundary_request", "boundary_policy", "settlement", "provenance_events",
    }
    optional = {"world_spec"}
    if not isinstance(payload, dict) or not required.issubset(payload) or set(payload) - required - optional:
        raise ValueError("Conformance payload has missing or undeclared fields")
    try:
        payload_size = len(json.dumps(
            payload, sort_keys=True, separators=(",", ":"), allow_nan=False
        ).encode("utf-8"))
    except (TypeError, ValueError) as exc:
        raise ValueError("Conformance payload must be finite JSON data") from exc
    if payload_size > 262144:
        raise ValueError("Conformance payload exceeds the 256 KiB limit")
    if not isinstance(payload["provenance_events"], list) or len(payload["provenance_events"]) > 128:
        raise ValueError("Provenance events must be a list containing at most 128 records")

    state = recognize_state(payload["state_snapshot"])
    objective = lock_objective(payload["objective"], payload["authority_declaration"])
    vector = define_vector(payload["fource_vector"])

    if vector["objective_id"] != objective["objective"]["objective_id"]:
        raise ValueError("O3 vector objective_id must match the O2 objective")
    if vector["initial_state_id"] != state["state_id"]:
        raise ValueError("O3 initial_state_id must match the O1 state_id")

    authority_actor = objective["authority"]["actor_id"]
    boundary_request = payload["boundary_request"]
    if not isinstance(boundary_request, dict) or boundary_request.get("actor_id") != authority_actor:
        raise ValueError("H3 actor_id must match the O2 declared human actor")

    world_spec = payload.get("world_spec", WORLD_SPEC)
    schema_errors = validate_world_spec(world_spec)
    boundary = check_boundary(boundary_request, payload["boundary_policy"])

    settlement_input = payload["settlement"]
    settlement_fields = {
        "admissibility", "evidence_status", "limitations", "unresolved",
        "revoked", "quarantine_required",
    }
    if not isinstance(settlement_input, dict) or set(settlement_input) != settlement_fields:
        raise ValueError("E4 settlement requires exactly the six declared fields")
    disposition = settle(**settlement_input)

    events = payload["provenance_events"]
    if not isinstance(events, list) or any(not isinstance(event, dict) for event in events):
        raise ValueError("Provenance events must be a list of objects")
    records = []
    previous = None
    for event in events:
        record = append_provenance(previous, event)
        records.append(record)
        previous = record["digest"]
    provenance = verify_provenance(records)

    blocked = boundary["status"] != "WITHIN_DECLARED_BOUNDARY"
    invalid_schema = bool(schema_errors)
    return {
        "version": VERSION,
        "status": "NONCONFORMANT" if blocked or invalid_schema else "REFERENCE_CHECKS_PASSED_AUTHORITY_UNVERIFIED",
        "scope": ["O1", "O2", "O3", "E3", "H3", "E4", "PROVENANCE"],
        "checks": {
            "O1": state,
            "O2": objective,
            "O3": vector,
            "E3": {"valid": not invalid_schema, "errors": schema_errors},
            "H3": boundary,
            "E4": disposition,
            "provenance": provenance,
        },
        "authority_status": "DECLARATION_UNAUTHENTICATED",
        "execution_authorized": False,
        "persistence_performed": False,
        "limitations": [
            "This endpoint runs reference checks only; it does not implement all twelve UFAP parameters.",
            "O2 human identity and approval credentials are not authenticated.",
            "H3 policy source and integrity are not authenticated.",
            "E4 settlement is a disposition, not permission to execute.",
            "Hash-linked provenance detects alteration but does not establish truth or external timestamping.",
        ],
    }



def review_conformance(payload):
    """Bind a human-declared steward decision to a freshly computed assessment.

    This records a decision-shaped artifact only. It does not authenticate
    the actor, verify institutional authority, persist records, or authorize
    any action.
    """
    if type(payload) is not dict or set(payload) != {"assessment_payload", "review_record"}:
        raise ValueError("Review request requires exactly assessment_payload and review_record")
    try:
        request_size = len(json.dumps(
            payload, sort_keys=True, separators=(",", ":"), allow_nan=False
        ).encode("utf-8"))
    except (TypeError, ValueError, UnicodeError) as exc:
        raise ValueError("Review request must be finite JSON data") from exc
    if request_size > 262144:
        raise ValueError("Review request exceeds the 256 KiB limit")
    assessment = assess_conformance(payload["assessment_payload"])
    assessment_sha256 = canonical_digest(assessment)
    review = validate_review(
        payload["review_record"], assessment_sha256=assessment_sha256
    )
    digest = review_digest(review, assessment_sha256=assessment_sha256)
    return {
        "version": VERSION,
        "assessment": assessment,
        "assessment_sha256": assessment_sha256,
        "review": review,
        "review_sha256": digest,
        "review_status": "HUMAN_DECISION_RECORDED_IDENTITY_UNAUTHENTICATED",
        "institutional_authority_verified": False,
        "decision_effect": "RECORD_ONLY",
        "execution_authorized": False,
        "persistence_performed": False,
        "limitations": [
            "The actor_id is attribution data; identity and credentials are not authenticated.",
            "The policy_ref is a reference only; policy authority and integrity are not verified.",
            "Evidence references are digest-bound identifiers; evidence content is not retrieved or judged here.",
            "The decision does not promote a claim, authorize execution, or change any institutional status.",
            "The review is returned to the caller and is not persisted by this endpoint.",
        ],
    }
