# Cognitive Mechanism Interface (CMI) v1.0

## Purpose

CMI is the versioned boundary between experimental cognitive mechanisms and Lumen's deterministic governance layer. It allows HCR, FSMC, RCI, and later mechanisms to submit structured proposals without acquiring authority over the systems that evaluate them.

CMI is a proposal-and-decision contract. It is not an execution protocol, a trust certificate, or evidence that a mechanism is scientifically valid.

## Artifacts

- `schemas/cmi_proposal.v1.schema.json`: mechanism-to-governance proposal envelope.
- `schemas/cmi_decision.v1.schema.json`: Lumen-issued decision envelope.
- `core/cmi.py`: schema validation, cross-field authority checks, and canonical proposal hashing.

## Proposal semantics

A proposal identifies its mechanism and version, origin, requested scope, input references, proposed operations, evidence references, resource budget, risk declaration, and idempotency key.

Every proposal is untrusted input, including proposals produced by a locally hosted or previously accepted mechanism. Input trust labels describe the referenced material; they do not confer trust on the proposal itself.

The allowed requested scopes are:

- `observe`: read/inspect only.
- `propose`: return classifications, hypotheses, or proposed adjustments/integrations/consolidations.
- `write_candidate`: request a bounded candidate write, subject to Lumen authorization and the receiving system's own validation.

The interface explicitly disallows external side effects. A mechanism cannot approve its own proposal, promote archived knowledge, alter governance, change its own authority, or directly authorize execution.

## Decision semantics

Only Lumen should issue a decision envelope. It binds to the exact canonical proposal using SHA-256 and includes the accepted scope, reasons, obstructions, and a ledger reference.

A decision cannot grant more authority than the proposal requested. High or unknown risk is limited to observation; moderate risk cannot receive candidate-write scope. Rejection, quarantine, and steward-review outcomes must grant no authority.

The decision schema's `issued_by` field is a structural assertion, not a cryptographic signature. Deployments requiring authenticated decisions must wrap or sign the decision using the system's configured signing and key-custody controls.

## Validation and use

Use `validate_cmi_proposal(proposal)` before any proposal enters a gate. Use `validate_cmi_decision(decision, proposal)` to validate a Lumen decision against the original proposal.

Validation returns a sorted list of errors; an empty list means the envelope satisfies this schema and the implemented cross-field checks. It does not mean the proposal is safe, true, beneficial, or approved for execution.

The canonical proposal digest is computed over UTF-8 JSON with sorted keys, compact separators, Unicode preserved, and non-finite numbers prohibited.

## Resource ceilings

CMI v1 bounds declared requests to 100 steps, 10 MiB, and 60 seconds. These are admission-contract ceilings, not proof that a backend enforces the declared budget. Runtime enforcement must independently meter and terminate work.

## Versioning and compatibility

The v1 schema files are immutable versioned contract artifacts. Incompatible changes require a new schema version rather than silently changing the meaning of v1. Hoshi and fource-md-kernel may consume the JSON Schemas independently without importing Lumen's Python package.
