from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any, Mapping

from jsonschema import Draft202012Validator, FormatChecker


_SCHEMA_DIR = Path(__file__).resolve().parent.parent / "schemas"
_PROPOSAL_SCHEMA = json.loads((_SCHEMA_DIR / "cmi_proposal.v1.schema.json").read_text(encoding="utf-8"))
_DECISION_SCHEMA = json.loads((_SCHEMA_DIR / "cmi_decision.v1.schema.json").read_text(encoding="utf-8"))
_PROPOSAL_VALIDATOR = Draft202012Validator(
    _PROPOSAL_SCHEMA, format_checker=FormatChecker()
)
_DECISION_VALIDATOR = Draft202012Validator(
    _DECISION_SCHEMA, format_checker=FormatChecker()
)

_SCOPE_RANK = {"none": -1, "observe": 0, "propose": 1, "write_candidate": 2}
_ACTION_RANK = {
    "observe": 0,
    "classify": 1,
    "propose_adjustment": 1,
    "propose_consolidation": 1,
    "propose_integration": 1,
}


def canonical_proposal_sha256(proposal: Mapping[str, Any]) -> str:
    """Return the digest binding a decision to one exact canonical proposal."""
    try:
        canonical = json.dumps(
            proposal,
            sort_keys=True,
            separators=(",", ":"),
            ensure_ascii=False,
            allow_nan=False,
        )
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError("CMI_PROPOSAL_NOT_CANONICAL_JSON") from exc
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _schema_errors(validator: Draft202012Validator, document: Any) -> list[str]:
    errors = []
    for error in validator.iter_errors(document):
        path = ".".join(str(part) for part in error.absolute_path) or "$"
        errors.append(f"{path}: {error.message}")
    return sorted(errors)


def validate_cmi_proposal(proposal: Any) -> list[str]:
    """Validate the CMI v1 proposal schema and cross-field authority invariants."""
    errors = _schema_errors(_PROPOSAL_VALIDATOR, proposal)
    if errors:
        return errors
    try:
        canonical_proposal_sha256(proposal)
    except ValueError as exc:
        return [str(exc)]

    input_ids = [item["input_id"] for item in proposal["inputs"]]
    operation_ids = [item["operation_id"] for item in proposal["operations"]]
    if len(input_ids) != len(set(input_ids)):
        errors.append("DUPLICATE_INPUT_ID")
    if len(operation_ids) != len(set(operation_ids)):
        errors.append("DUPLICATE_OPERATION_ID")

    requested_rank = _SCOPE_RANK[proposal["scope"]["requested_action"]]
    for operation in proposal["operations"]:
        if _ACTION_RANK[operation["action"]] > requested_rank:
            errors.append(
                f"OPERATION_EXCEEDS_REQUESTED_SCOPE:{operation['operation_id']}"
            )
    return sorted(errors)


def validate_cmi_decision(decision: Any, proposal: Any) -> list[str]:
    """Validate a Lumen decision and bind it to the exact proposal digest and scope."""
    errors = _schema_errors(_DECISION_VALIDATOR, decision)
    if errors:
        return errors
    proposal_errors = validate_cmi_proposal(proposal)
    if proposal_errors:
        errors.extend(f"PROPOSAL_INVALID:{item}" for item in proposal_errors)
        return sorted(errors)

    expected_digest = canonical_proposal_sha256(proposal)
    if not isinstance(decision, Mapping):
        return sorted(errors + ["DECISION_MUST_BE_OBJECT"])
    if decision.get("proposal_id") != proposal.get("proposal_id"):
        errors.append("DECISION_PROPOSAL_ID_MISMATCH")
    if decision.get("proposal_sha256") != expected_digest:
        errors.append("DECISION_PROPOSAL_DIGEST_MISMATCH")

    outcome = decision.get("decision")
    accepted_scope = decision.get("accepted_scope")
    if outcome == "ACCEPT_PROPOSAL":
        if accepted_scope == "none":
            errors.append("ACCEPTED_DECISION_REQUIRES_NONEMPTY_SCOPE")
        elif accepted_scope in _SCOPE_RANK:
            requested = proposal["scope"]["requested_action"]
            if _SCOPE_RANK[accepted_scope] > _SCOPE_RANK[requested]:
                errors.append("DECISION_SCOPE_EXCEEDS_PROPOSAL_REQUEST")
            risk = proposal["risk"]["level"]
            if risk in {"high", "unknown"} and accepted_scope not in {"none", "observe"}:
                errors.append("HIGH_OR_UNKNOWN_RISK_LIMITED_TO_OBSERVATION")
            if risk == "moderate" and accepted_scope == "write_candidate":
                errors.append("MODERATE_RISK_CANNOT_WRITE_CANDIDATE")
    elif accepted_scope != "none":
        errors.append("NON_ACCEPTED_DECISION_MUST_HAVE_NO_AUTHORITY")

    return sorted(errors)
