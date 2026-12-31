# Atelier · Veyra v0.2

## Architectural home

Veyra is part of the existing Lumen Observatory architecture: select **Architect-Artisan (6) → Atelier · Veyra**. The canonical implementation lives in `research/veyra/`. This is an extension of that instrument, not a separate Veyra platform or parallel interface.

## Entry point and operation

Start the Lumen FastAPI runtime from the repository root with
`uvicorn api.server:app --host 127.0.0.1 --port 8000` (install the repository's
Python dependencies first). Enter the runtime URL in the dialog; if
LUMEN_API_TOKEN is configured, enter that token. It is held only in the dialog
and cleared on close. The runtime's existing origin and authentication rules
apply. A static page alone cannot execute the Python engine.

Load a seed control, edit its JSON, or enter an objective and request a proposal
using the existing Architect model route. Review the proposed JSON before
explicitly evaluating it. Model access uses the existing Observatory provider
configuration. The adapter does not automatically run generated proposals.

## Fource foundations and UFAP

Read `FOURCE_UFAP_V2.md` for the consolidated working specification. It preserves the original Fource foundations, two independent research tracks, all twelve canonical UFAP parameters, and the multiplicative coherence expression. `FOURCE_FOUNDATIONS_V1.md` remains the historical baseline.

The existing adapter validates its bundled Experiment 009 World Specification against `world_spec.schema.json` before evaluating a design. The schema requires complete nested ontology, spatial, temporal, boundary, observable, intervention, and provenance structures. The current environment phase coefficients are recorded in the specification.

UFAP is `not_assessed` unless all four normalized layer values (O, E, H, X) are supplied. Supplied values yield only a `calculated_unverified` arithmetic result with `assessment_status: unsubstantiated`; evidence, rubric validity, and assessor independence are not verified. Missing values are never inferred from organism metrics.

The Draft 2020-12 World Specification contract is `world_spec.schema.json`. The current Experiment 009 metadata remains a draft; structural schema validity does not mean the world has been frozen, scientifically validated, or independently replicated.

## Boundary

The browser is the interface; the Python adapter runs the deterministic world.
The API provides example and evaluation endpoints under `/atelier/veyra`.
Evaluation accepts at most eight nodes and twelve cycles, validates the design,
and returns descriptive metrics. Invalid designs return errors.

The read-only `POST /atelier/veyra/conformance` endpoint runs the selected
reference checks for O1, O2, O3, E3, H3, E4, and hash-linked provenance. It
checks the submitted world specification against the bundled Draft 2020-12
schema, cross-checks objective/state/actor references, and returns a structured
report. Its request must include the state snapshot, objective and authority
declaration, Fource Vector, boundary request and policy, settlement inputs, and
provenance events. The optional `world_spec` defaults to the bundled Experiment
009 specification. Requests are capped at 256 KiB and 128 provenance events.

The endpoint is protected by the same Lumen runtime bearer-token/local-only
middleware as the other Atelier runtime operations. It does not write the ledger,
persist provenance, invoke a model, execute a Fource Vector, or start a research
sweep. Its hash-linked records are returned in the response only.

**Important:** O2 records a declared human approval but does not authenticate
the person or credential. H3 evaluates the supplied policy but does not
authenticate its source or integrity. A structurally conformant report is not
a complete UFAP certification, evidence validation, or authorization to act.
E4 dispositions—including ACCEPT—never authorize execution.
The design digest identifies the submitted normalized JSON representation, not
a canonical graph identity. Graph novelty is a separate metric.

## Steward review boundary

The authenticated, read-only `POST /atelier/veyra/review` endpoint accepts the
original conformance request plus a `UFAP_STEWARD_REVIEW_V1` record. It
recomputes the assessment, hashes the exact returned report, and rejects a
review whose `assessment_sha256` does not match. The review record includes
evidence references with SHA-256 digests, explicit limitations, reviewer
attribution, an `APPROVE`, `HOLD`, or `REJECT` decision, rationale, UTC
timestamp, and policy reference. The JSON Schema is
`schemas/ufap_steward_review.v1.schema.json`; pure validation and digest logic
live in `core/ufap_steward_review.py`.

The endpoint returns both the assessment and review digests. It does not
authenticate the reviewer, verify the policy reference, retrieve or evaluate
the referenced evidence, persist either record, promote a claim, alter
institutional status, or authorize execution. The decision is
`RECORD_ONLY`. An `APPROVE` value means only that the submitted record
contains that declared decision; it is not authenticated institutional
approval. The complete request is limited to 256 KiB.

### Durable review history and revocation

The authenticated `POST /atelier/veyra/review/commit` endpoint recomputes and
validates the assessment-bound review, then appends it to the existing
`LumenLedger` as a typed steward event. The authenticated
`GET /atelier/veyra/review/history` endpoint returns the event chain and
derived current standing. The authenticated
`POST /atelier/veyra/review/revoke` endpoint accepts a
`UFAP_STEWARD_REVOCATION_V1` record referencing a review digest already in
that history. Revocation is a new event; the original review is never edited
or deleted. The ledger verifies event sequence, previous-hash links, record
hashes, review schemas, review digests, revocation references, and duplicate
revocations. SQLite triggers reject ordinary update/delete attempts.

The typed steward event stream is stored alongside the existing ledger in the
same configured SQLite/Turso database. It has its own SHA-256 event chain
because steward decisions are not CUC vitals and must not be represented as
synthetic coherence measurements. Integrity hashes detect accidental or
unauthorized alteration when the trusted database and verification code remain
intact; they do not provide external notarization or prove actor identity.

The commit/revoke operations remain recordkeeping only. They do not
authenticate reviewer identity, validate institutional authority or policy,
retrieve evidence, promote claims, or authorize execution. A revoked review
remains visible in history with current standing `REVOKED`.

## Limitations and release gate

The engine is a synthetic model, not evidence of consciousness, imagination,
or a new physical principle. Routing is greedy and node-ID dependent; nutrients
are acquired but not consumed; mortality and environmental feedback are absent.
The model proposal is not an independent evaluator. Deterministic metrics are
descriptive and do not constitute independent scientific review.

Experiment 009 still requires frozen splits, baselines, scoring, invariance
review, and a reproducibility manifest. Verify CI, browser/runtime connectivity,
model proposal behavior, schema validation, and failure handling before
merging. No autonomous loop is enabled.
