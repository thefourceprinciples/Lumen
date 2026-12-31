"""Bounded Architect-Artisan / Veyra research adapter.

No persistence, model calls, autonomous loop, or physical validation.
"""
from dataclasses import asdict
import hashlib
import json
from .engine import Node, Organism, seeds, validate, evaluate
from .ufap import assess as assess_ufap, unassessed

VERSION = "atelier-veyra/0.2"
WORLD_SPEC = {
    "spec_id": "VEYRA_EXPERIMENT_009",
    "version": "0.3.0",
    "title": "Bounded hybrid coastal micro-ecosystem",
    "domain": "synthetic computational ecosystem",
    "status": "draft",
    "reality_status": "computational_model",
    "fource_track": "systems",
    "limitations": [
        "The current engine is a synthetic model, not a physical simulation.",
        "Routing is greedy and node-ID dependent.",
        "Nutrients are acquired but not consumed.",
        "Mortality, physical flow mechanics, evolution, and organism-to-environment feedback are absent.",
        "The world specification remains draft pending experiment review."
    ]
}


def example():
    org = seeds()["Sunweft"]
    return {"name": "Sunweft control", "cycles": 1,
            "nodes": [asdict(n) for n in org.nodes], "edges": list(org.edges)}


def run_design(payload):
    """Evaluate one explicit design against fixed seed references; never write state."""
    if not isinstance(payload, dict):
        raise ValueError("Design must be an object")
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
