# Phase 4f — Visual Evidence Steward Console

Status: implemented as a browser-session prototype; not a durable ledger or authenticated workflow.

## Presentation model

The sensory console keeps three categories visibly separate:

1. **WITNESS_PRIMARY** — a user-initiated local camera still, PNG digest, dimensions, timestamp, and capture provenance.
2. **SYNTHESIS_DERIVED** — the provider's unverified interpretation, model, question, timestamp, image digest, and exact primary-record digest.
3. **STEWARD_REVIEW / STEWARD_REVOCATION** — a human-entered decision and rationale, followed where requested by a separate revocation record referencing the exact review digest.

Record digests use sorted-key JSON and ASCII escaping to match the Python canonical JSON convention used by the visual evidence validators. The browser prototype computes these hashes locally.

## Deliberate limitations

- Records and review history exist only in JavaScript memory for the current page session. Refresh, navigation, or page closure loses them.
- The image preview remains in the browser canvas; this workflow does not write image bytes or metadata to disk, a database, GitHub, or a provider archive.
- The provider receives an image only after the existing explicit per-image confirmation.
- The actor ID is user-entered attribution text. It is not authentication, a verified identity, or proof that a distinct steward acted.
- APPROVE, HOLD, and REJECT are review annotations only. None promotes a claim, establishes scientific truth, changes kernel state, or authorizes an actuator.
- Revocation adds a new session record and leaves the original review unchanged.
- Clearing or replacing a capture clears the current primary/derived display. Earlier review annotations remain visible in the current session as history.
- No review API, persistence endpoint, or server-side identity claim is introduced.

## Validation and next gate

The existing Python record validators remain the normative validation layer for persisted or imported records. The browser view is a prototype and must not be treated as a substitute for server-side validation.

Before durable use, define and independently test authenticated steward identity, authorization policy, private storage boundaries, retention and deletion behavior, backup/restore, audit checkpoints, and concurrency/revocation semantics. Until then, keep this console explicitly session-only.
