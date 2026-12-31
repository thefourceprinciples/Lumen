"""Deterministic UFAP conformance primitives for the Lumen Atelier boundary.

This is a reference conformance harness, not an identity provider, policy authority,
general-purpose executor, or empirical validation of Fource.
"""
from copy import deepcopy
from hashlib import sha256
import json
from math import isfinite

from jsonschema import Draft202012Validator


_STATE_CLASSES = ("observed", "declared", "inferred", "unknown", "unavailable", "stale")
_DISPOSITIONS = {
    "ACCEPT",
    "ACCEPT_WITH_LIMITATIONS",
    "HOLD_FOR_REVIEW",
    "REJECT",
    "QUARANTINE",
    "REVOKE_OR_REASSESS",
}


def _canonical(value):
    try:
        return json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)
    except (TypeError, ValueError) as exc:
        raise ValueError("Value must be finite, JSON-serializable data") from exc


def _finite_nonnegative(value):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return False
    try:
        return isfinite(float(value)) and value >= 0
    except (OverflowError, ValueError):
        return False


def recognize_state(snapshot):
    """O1: require explicit, non-overlapping epistemic classifications."""
    required = {"state_id", *_STATE_CLASSES}
    if not isinstance(snapshot, dict) or set(snapshot) != required:
        raise ValueError("O1 state requires state_id and all six state classifications")
    if not isinstance(snapshot["state_id"], str) or not snapshot["state_id"].strip():
        raise ValueError("O1 state_id must be a non-empty string")
    seen = set()
    result = {"state_id": snapshot["state_id"].strip()}
    for category in _STATE_CLASSES:
        values = snapshot[category]
        if not isinstance(values, list) or any(
            not isinstance(item, str) or not item.strip() for item in values
        ):
            raise ValueError(f"O1 {category} must be a list of non-empty field names")
        normalized = [item.strip() for item in values]
        if len(normalized) != len(set(normalized)) or seen.intersection(normalized):
            raise ValueError("O1 fields must be unique and assigned to exactly one classification")
        seen.update(normalized)
        result[category] = normalized
    result["status"] = "recognized_scope_not_completeness"
    return result


def lock_objective(objective, authority_declaration):
    """O2: record a human approval declaration without pretending to authenticate it."""
    if not isinstance(objective, dict):
        raise ValueError("O2 objective must be an object")
    required = {"objective_id", "statement", "constraints"}
    if set(objective) != required:
        raise ValueError("O2 objective requires exactly objective_id, statement, and constraints")
    for key in ("objective_id", "statement"):
        if not isinstance(objective[key], str) or not objective[key].strip():
            raise ValueError(f"O2 {key} must be a non-empty string")
    if not isinstance(objective["constraints"], list) or any(
        not isinstance(item, str) or not item.strip() for item in objective["constraints"]
    ):
        raise ValueError("O2 constraints must be a list of non-empty strings")
    if not isinstance(authority_declaration, dict):
        raise ValueError("O2 requires an explicit authority declaration")
    if authority_declaration.get("actor_type") != "human":
        raise PermissionError("O2 model or non-human proposals cannot lock an objective")
    for key in ("actor_id", "approval_ref"):
        if not isinstance(authority_declaration.get(key), str) or not authority_declaration[key].strip():
            raise ValueError(f"O2 authority declaration requires {key}")
    return {
        "objective": deepcopy(objective),
        "authority": deepcopy(authority_declaration),
        "status": "human_approval_declared_not_authenticated",
        "authorization_verified": False,
    }


def define_vector(vector):
    """O3: validate a bounded, versioned Fource Vector without executing it."""
    required = {
        "vector_id", "version", "objective_id", "strategy", "initial_state_id",
        "resources", "constraints", "permitted_operations",
        "completion_conditions", "replanning_conditions",
    }
    if not isinstance(vector, dict) or set(vector) != required:
        raise ValueError("O3 vector is missing required fields or contains undeclared fields")
    for key in ("vector_id", "objective_id", "strategy", "initial_state_id"):
        if not isinstance(vector[key], str) or not vector[key].strip():
            raise ValueError(f"O3 {key} must be a non-empty string")
    if type(vector["version"]) is not int or vector["version"] < 1:
        raise ValueError("O3 version must be a positive integer")
    if not isinstance(vector["resources"], dict):
        raise ValueError("O3 resources must be an object")
    for name, amount in vector["resources"].items():
        if not isinstance(name, str) or not name.strip():
            raise ValueError("O3 resource names must be non-empty strings")
        if not _finite_nonnegative(amount):
            raise ValueError("O3 resource bounds must be finite non-negative numbers")
    for key in ("constraints", "permitted_operations", "completion_conditions", "replanning_conditions"):
        if not isinstance(vector[key], list) or any(
            not isinstance(item, str) or not item.strip() for item in vector[key]
        ):
            raise ValueError(f"O3 {key} must be a list of non-empty strings")
    normalized = deepcopy(vector)
    normalized["digest"] = sha256(_canonical(vector).encode("utf-8")).hexdigest()
    normalized["status"] = "bounded_vector_declared_not_authorized"
    return normalized


def validate_schema(instance, schema):
    """E3: validate a payload against a Draft 2020-12 schema, failing closed."""
    try:
        Draft202012Validator.check_schema(schema)
        validator = Draft202012Validator(schema)
        errors = sorted(
            validator.iter_errors(instance),
            key=lambda error: (list(map(str, error.absolute_path)), error.message),
        )
    except Exception as exc:
        raise ValueError("E3 schema is invalid; validation failed closed") from exc
    return [
        f"{'.'.join(map(str, error.absolute_path)) or '<root>'}: {error.message}"
        for error in errors
    ]


def check_boundary(request, policy):
    """H3: check a request against a separately supplied boundary policy.

    The request cannot supply or modify the policy. This function checks declared
    limits only; it does not authenticate the policy source or actor identity.
    """
    required_request = {"actor_id", "operation", "data_scopes", "resources"}
    required_policy = {"allowed_actors", "allowed_operations", "allowed_data_scopes", "resource_limits"}
    if not isinstance(request, dict) or set(request) != required_request:
        raise ValueError("H3 request has missing or undeclared fields")
    if not isinstance(policy, dict) or set(policy) != required_policy:
        raise ValueError("H3 policy has missing or undeclared fields")
    for key in ("allowed_actors", "allowed_operations", "allowed_data_scopes"):
        values = policy[key]
        if not isinstance(values, list) or any(not isinstance(v, str) or not v.strip() for v in values):
            raise ValueError(f"H3 policy {key} must be a list of non-empty strings")
    if not isinstance(policy["resource_limits"], dict) or not isinstance(request["resources"], dict):
        raise ValueError("H3 resource limits and request resources must be objects")
    for resource, limit in policy["resource_limits"].items():
        if not isinstance(resource, str) or not resource.strip() or not _finite_nonnegative(limit):
            raise ValueError("H3 policy resource limits must be finite non-negative numbers")
    if not isinstance(request["actor_id"], str) or not request["actor_id"].strip():
        raise ValueError("H3 actor_id must be a non-empty string")
    if not isinstance(request["operation"], str) or not request["operation"].strip():
        raise ValueError("H3 operation must be a non-empty string")
    if request["actor_id"] not in policy["allowed_actors"]:
        return {"status": "BLOCKED", "reason": "actor_outside_boundary"}
    if request["operation"] not in policy["allowed_operations"]:
        return {"status": "BLOCKED", "reason": "operation_outside_boundary"}
    if not isinstance(request["data_scopes"], list) or any(
        not isinstance(scope, str) or not scope.strip() for scope in request["data_scopes"]
    ):
        raise ValueError("H3 data_scopes must be a list of non-empty strings")
    if any(scope not in policy["allowed_data_scopes"] for scope in request["data_scopes"]):
        return {"status": "BLOCKED", "reason": "data_scope_outside_boundary"}
    for resource, amount in request["resources"].items():
        if not isinstance(resource, str) or not resource.strip() or not _finite_nonnegative(amount):
            raise ValueError("H3 request resources must be finite non-negative numbers")
        if resource not in policy["resource_limits"]:
            return {"status": "BLOCKED", "reason": "resource_not_permitted"}
        if amount > policy["resource_limits"][resource]:
            return {"status": "BLOCKED", "reason": "resource_limit_exceeded"}
    return {"status": "WITHIN_DECLARED_BOUNDARY", "reason": None}


def settle(admissibility, evidence_status, limitations=(), unresolved=(), revoked=False, quarantine_required=False):
    """E4: produce a disposition; never grants execution authority."""
    if not isinstance(admissibility, str) or admissibility not in {"allowed", "denied", "unknown"}:
        raise ValueError("E4 admissibility must be allowed, denied, or unknown")
    if not isinstance(evidence_status, str) or evidence_status not in {"sufficient", "limited", "insufficient", "not_supplied"}:
        raise ValueError("E4 evidence_status is not recognized")
    if not isinstance(limitations, (list, tuple)) or not isinstance(unresolved, (list, tuple)):
        raise ValueError("E4 limitations and unresolved items must be lists")
    if any(not isinstance(item, str) or not item.strip() for item in (*limitations, *unresolved)):
        raise ValueError("E4 limitations and unresolved items must be non-empty strings")
    if type(revoked) is not bool or type(quarantine_required) is not bool:
        raise ValueError("E4 revoked and quarantine_required must be booleans")
    if revoked:
        disposition = "REVOKE_OR_REASSESS"
    elif admissibility == "denied":
        disposition = "REJECT"
    elif quarantine_required:
        disposition = "QUARANTINE"
    elif admissibility == "unknown" or evidence_status in {"insufficient", "not_supplied"} or unresolved:
        disposition = "HOLD_FOR_REVIEW"
    elif evidence_status == "limited" or limitations:
        disposition = "ACCEPT_WITH_LIMITATIONS"
    else:
        disposition = "ACCEPT"
    if disposition not in _DISPOSITIONS:
        raise RuntimeError("E4 produced an undeclared disposition")
    return {
        "disposition": disposition,
        "admissibility": admissibility,
        "evidence_status": evidence_status,
        "limitations": list(limitations),
        "unresolved": list(unresolved),
        "execution_authorized": False,
    }


def append_provenance(previous_digest, event):
    """Append one hash-linked record; callers retain prior records unchanged."""
    if previous_digest is not None and (
        not isinstance(previous_digest, str) or len(previous_digest) != 64
        or any(ch not in "0123456789abcdef" for ch in previous_digest)
    ):
        raise ValueError("Provenance previous_digest must be a lowercase SHA-256 digest or None")
    payload = {"previous_digest": previous_digest, "event": deepcopy(event)}
    digest = sha256(_canonical(payload).encode("utf-8")).hexdigest()
    return {**payload, "digest": digest}


def verify_provenance(records):
    """Verify ordering and hashes for an append-only provenance sequence."""
    if not isinstance(records, (list, tuple)):
        return {"valid": False, "failed_index": 0}
    previous = None
    for index, record in enumerate(records):
        if not isinstance(record, dict) or set(record) != {"previous_digest", "event", "digest"}:
            return {"valid": False, "failed_index": index}
        if record["previous_digest"] != previous:
            return {"valid": False, "failed_index": index}
        try:
            expected = append_provenance(previous, record["event"])["digest"]
        except ValueError:
            return {"valid": False, "failed_index": index}
        if record["digest"] != expected:
            return {"valid": False, "failed_index": index}
        previous = record["digest"]
    return {"valid": True, "record_count": len(records), "head_digest": previous}
