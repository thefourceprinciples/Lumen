# Lumen — LKI Integration Execution Plan v1

**Status:** Proposed implementation work plan  
**Authority:** Steward review required for authority-bearing actions  
**Scope:** Lumen's integration with LKI records, Hoshi intake, kernel validation and continuity  
**Implementation claim:** This document does not claim the target integrations are complete.

## 1. Role

Lumen is the replaceable, human-facing Steward Console and research coordination layer. It presents institutional state, coordinates bounded workflows, and connects service adapters. It is not the canonical owner of every record contract, the sole institutional archive, or an authority-bearing model.

The target user experience remains the five-area model in `STEWARD_INTERFACE_AND_CONTINUITY.md`:

1. Institution map.
2. Work in progress.
3. Knowledge and evidence.
4. Steward decisions.
5. Operations and continuity.

A status must link to its supporting record/test or be labeled as a proposal or unknown.

## 2. Consume existing contracts; do not invent a parallel envelope

Integration must begin with these existing artifacts:

- LKI `schemas/knowledge-envelope.v1.schema.json`.
- LKI `docs/LKI_ARTIFACT_INTERCHANGE_CONTRACT_V0_1.md`.
- Kernel `RESEARCH_MANDATE_V1`, `RESEARCH_DOSSIER_V1`, `CLAIM_LEDGER_V1`, and `FOURCE_DELTA_STATE_V2` schemas and dependency register.
- Existing Lumen copies of kernel schemas, treated as derived copies until synchronization and ownership are verified.

Do not create a second Lumen-owned universal knowledge envelope. Do not rename kernel contracts as `CUC-ingest-v1`. Keep Lumen work-item, outbox and cycle-delta records distinct from institutional records and kernel audit deltas.

## 3. Integration state model

For every external record, Lumen should make the following states explicit:

`RECEIVED` → `QUARANTINED` → `STRUCTURALLY_VALIDATED` → `INTEGRITY_CHECKED` → `REFERENCES_RESOLVED` → `READY_FOR_REVIEW`.

Failure at any stage produces a recorded `HOLD` or `REJECTED` result with a reason. A successful structural or digest check does not transition a claim to an accepted epistemic state and does not authorize publication.

The exact serialized state vocabulary must be reconciled with existing schemas before implementation; this sequence is an operational model, not a new canonical enum.

## 4. Hoshi intake boundary

The Hoshi adapter should accept a versioned export bundle, not an arbitrary trusted object.

Minimum expected content:

- LKI record envelope and schema version.
- Artifact identity and immutable revision.
- Original source bytes or explicit source locator and retrieval limitation.
- Digest algorithm, scope, encoding and value.
- Derived artifacts and transformation lineage.
- Hoshi producer/version and source capture metadata.
- Evidence references, uncertainty and limitations.
- Optional signatures with separately configured trust roots.

Validation requirements:

- Enforce size and media-type limits before parsing.
- Preserve the original payload separately from extracted text and synthesis.
- Reject malformed JSON, duplicate identifiers, unsupported mandatory schema versions and invalid digest encodings.
- Verify the digest against the exact declared byte scope.
- Resolve references before marking an item ready for review.
- Make retries idempotent; detect replay without overwriting an existing revision.
- Quarantine unknown signers and untrusted sources.
- Never accept a public key or authority claim supplied only by the incoming payload.

The Hoshi adapter must not infer reviewer authority from a capsule signature, a producer identity, a CUC score, or a successful hash.

## 5. Kernel verification boundary

Lumen may request validation from the kernel and display the resulting bounded report. The report must identify:

- Contract and schema version.
- Subject record/revision.
- Kernel revision and verifier identifier.
- Inputs and referenced evidence.
- Checks actually performed.
- Result and failure reasons.
- Limitations and timestamp.
- Conformance level, if supported by recorded evidence.

Lumen must not transform a structural pass into a semantic pass, an independent review, or an institutional decision. Existing C0-C4 conformance levels are scoped to a contract, producer/consumer pair and pinned revisions; they are not release authorization.

## 6. Claim, review and authority boundary

Keep these actions separate:

- Propose a claim or revision.
- Validate structure and explicit constraints.
- Review evidence and limitations.
- Adjudicate through the applicable authorized human process.
- Execute a separately authorized bounded action.
- Revoke a decision, delegation or claim status and trigger dependency reassessment.

No model may grant itself authority, certify its own output, silently promote a claim, or infer approval from silence. If the applicable authority cannot be verified, Lumen must present HOLD and identify the missing evidence.

Do not assume the existence of a governance council or a particular ratification history unless supported by the governing records.

## 7. Continuity and provider independence

The implementation must preserve the target properties already documented in `STEWARD_INTERFACE_AND_CONTINUITY.md`:

- Work checkpoints are portable and readable without an AI.
- Canonical records are not held only in chat history or browser-local storage.
- Provider adapters can be disabled or replaced without changing record identity, provenance, authority or epistemic status.
- Export and restore do not require the originating Lumen session.
- Read-only/manual operation remains possible during model outage.
- Secrets are never included in public exports.

A zero-migration Lumen replacement is a target acceptance criterion, not an existing guarantee. Demonstrate it through an export/import and clean-environment recovery test.

## 8. Execution backlog

### LUM-INT-01 — Contract crosswalk
Pin LKI envelope, artifact interchange and kernel schema revisions. Identify Lumen's local copies and compare them with their nominated sources. Record mismatches; do not silently overwrite.

**Acceptance:** A reviewable crosswalk with source paths, commit SHAs, schema versions and copy status.

### LUM-INT-02 — Intake adapter boundary
Define adapter interfaces and failure codes for quarantine, schema validation, digest verification, reference resolution and idempotent persistence.

**Acceptance:** Positive and negative fixture tests; no authority-bearing state transition.

### LUM-INT-03 — Hoshi export/import fixture
Use a synthetic source bundle with original bytes, extracted text, provenance and a digest. Exercise it through a Hoshi exporter and Lumen test consumer at pinned revisions.

**Acceptance:** Exact bytes and provenance survive round-trip; tampering, missing source, duplicate replay and unsupported schema are held or rejected.

### LUM-INT-04 — Kernel verification adapter
Wrap existing kernel validation without duplicating schema semantics in Lumen. Surface the exact verifier result and limitations.

**Acceptance:** Tests show that a structural pass cannot mark a claim accepted or reviewed.

### LUM-INT-05 — Review and dependency presentation
Show source, evidence, synthesis, claim revision, verification, review and decision as separate linked records. Display affected dependents when a claim is revised or revoked.

**Acceptance:** A test investigation demonstrates the complete lineage and explicit HOLD behavior for unresolved authority.

### LUM-INT-06 — Portable investigation export
Export work item, record envelopes, artifacts or source locators, provenance, verification reports, review events and dependency references in a versioned bundle.

**Acceptance:** Export validates and restores in a clean browser/profile or independent consumer without model access.

### LUM-INT-07 — Continuity drill
Disable all model providers; reopen a checkpoint; inspect sources and decisions; run available deterministic checks; export and restore.

**Acceptance:** Operator report lists successful tasks, blocked tasks, manual steps, data loss (if any), and recovery limitations.

## 9. Procedure register alignment

The existing OPS-010 procedure (Hoshi–Lumen dossier exchange) remains `PLANNED` until the export/import fixture and end-to-end evidence exist. Do not mark procedures `VERIFIED` based solely on documentation, a schema, or a passing unit test.

Update the operating procedure register only when implementation evidence supports a status transition.

## 10. Out of scope

- No change to Charter authority or epistemic promotion rules.
- No claim that CUCFS is the canonical production archive.
- No automatic adoption of new ownership assignments.
- No replacement of the LKI envelope or kernel schemas.
- No provider lock-in.
- No destructive data migration.
- No silent schema normalization of scientific metrics.

**Completion condition:** Lumen can coordinate one portable investigation from source intake through bounded validation and human review, then export and restore it independently.
