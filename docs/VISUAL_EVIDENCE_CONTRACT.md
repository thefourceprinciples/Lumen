# Phase 4a — Visual evidence contract

Status: proposed contract; not an implemented ledger or authorization mechanism.

## Separation of records

- WITNESS_PRIMARY: captured image bytes, SHA-256, media type, dimensions,
  capture provenance (including unknowns), and acquisition time if available.
  A digest establishes byte identity, not authenticity or truth.
- SYNTHESIS_DERIVED: model interpretation, provider, model, question, timestamp,
  and reference to the exact primary digest. Status remains INTERPRETED_UNVERIFIED.
- STEWARD_REVIEW: separate attributable review referencing exact record digests,
  with decision, rationale and timestamp. No model may author a human review.
- CLAIM_EVALUATION: separate claim process under the existing claim ledger.
  No automatic promotion from capture, interpretation or review.

## Consent and retention

Capture is local by default. Provider submission requires explicit per-image
consent and provider/model disclosure. Persistence requires separate consent,
including disclosure of storage location and retention. Provider submission
consent is not permission to retain. Do not store raw images by default.
An image digest without retained bytes cannot reconstruct the image.
Do not include credentials in records. Sensitive content must not be logged.

## Integrity and provenance

Use SHA-256 over exact image bytes. Validate bounded single-frame PNG input.
Use canonical, versioned serialization for record hashes; reject non-finite
numbers and unknown fields. Record links must resolve to the exact referenced
digest. Keep primary and derived records distinct. Hash chains detect certain
changes but do not establish origin or prevent wholesale rewriting without
independent checkpoints. Never silently repair or backfill provenance.

## Authority

No capture, interpretation or automated process may grant itself authority.
No actuator, kernel cycle or claim promotion is triggered by this workflow.
Review, hold, rejection and revocation must be independently attributable;
revocation is a new record, not silent rewriting. Q5 promotion remains subject
to the existing distinct human authority process.

## Proposed implementation sequence

1. Phase 4b: versioned schema and pure validation with deterministic tests.
2. Phase 4c: explicit opt-in local persistence and integrity verification.
3. Phase 4d: steward review and revocation records.
4. Phase 4e: console integration and end-to-end consent/retention tests.

Before implementation, resolve retention, deletion, access control, backup and
checkpoint policies. Do not equate append-only records with permanent retention
of image bytes. No provider or model is authorized by this contract alone.
