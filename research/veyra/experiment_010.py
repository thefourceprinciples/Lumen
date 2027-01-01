"""Experiment 010: bounded structural dissolution, not cosmological physics."""
from dataclasses import asdict
import hashlib
import json

from .engine import Node, Organism, signature, validate

VERSION = "VEYRA_EXPERIMENT_010/0.1.0"


def digest(value):
    """Canonical digest of a JSON-compatible record."""
    return hashlib.sha256(json.dumps(
        value, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode("utf-8")).hexdigest()


def snapshot(org):
    """Capture a valid bounded structure; no dynamic resource state is modeled."""
    errors = validate(org)
    if errors or len(org.nodes) > 8:
        raise ValueError("A valid structure of at most eight nodes is required")
    return {
        "nodes": [asdict(n) for n in sorted(org.nodes, key=lambda n: n.id)],
        "edges": sorted([sorted((a, b)) + [kind] for a, b, kind in org.edges]),
    }


def dissolve(org, removed_ids):
    """Remove explicitly selected nodes and incident edges, retaining the rest."""
    original = snapshot(org)
    if not isinstance(removed_ids, (list, tuple)) or any(
        not isinstance(i, str) for i in removed_ids
    ):
        raise ValueError("removed_ids must be a list or tuple of node IDs")
    ids = {n.id for n in org.nodes}
    removed = set(removed_ids)
    if len(removed) != len(removed_ids) or not removed <= ids:
        raise ValueError("Duplicate or unknown removed node ID")
    residual = {
        "nodes": [n for n in original["nodes"] if n["id"] not in removed],
        "edges": [e for e in original["edges"] if e[0] not in removed and e[1] not in removed],
    }
    return {
        "version": VERSION,
        "original_sha256": digest(original),
        "removed_ids": sorted(removed),
        "residual": residual,
        "residual_sha256": digest(residual),
    }


def reconstitute(residual):
    """Use only surviving structure. Never consult the original or seed fixtures."""
    nodes = tuple(Node(n["id"], n["kind"], tuple(n["cell"])) for n in residual["nodes"])
    edges = tuple(tuple(e) for e in residual["edges"])
    candidate = Organism(nodes, edges)
    errors = validate(candidate)
    if errors:
        return None, errors
    return candidate, []


def run_experiment(org, removed_ids):
    """Compare residual-only reconstruction against the original after recovery."""
    record = dissolve(org, removed_ids)
    candidate, errors = reconstitute(record["residual"])
    recovered = candidate is not None
    exact = recovered and signature(candidate) == signature(org)
    result = {
        "experiment": VERSION,
        "status": "exploratory",
        "dissolution": record,
        "residual_valid": recovered,
        "residual_errors": errors,
        "exact_structural_recovery": bool(exact),
        "recovered_node_count": len(candidate.nodes) if recovered else 0,
        "limitations": [
            "Structural deletion only; no energy, entropy or spacetime dynamics.",
            "No missing components are inferred or regenerated.",
            "Recovery is compared using typed, cell-preserving graph equivalence.",
            "Original digest is provenance, not a reconstruction input.",
            "No claim about physical cosmology or Fource is established.",
        ],
    }
    result["result_sha256"] = digest(result)
    return result
