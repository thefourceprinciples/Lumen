# Living Knowledge Institute — Operating Procedures Register

**Status:** Adopted as a gradually maintained operational register.  
**Rule:** A procedure's status reflects demonstrated implementation and evidence, not intention or model-generated confidence.

## Procedure lifecycle

- `PLANNED` — need identified; procedure not yet written.
- `DRAFT` — human-readable steps exist; not yet tested end to end.
- `IMPLEMENTED_UNVERIFIED` — code or process exists; execution evidence is incomplete.
- `VERIFIED` — an identified operator has followed the steps and recorded evidence, including failures and recovery.
- `RETIRED` — superseded, with a replacement and migration path identified.

## Initial procedure register

| ID | Procedure | Status | Current boundary / next evidence |
|---|---|---|---|
| OPS-001 | Define a work item and scope | DRAFT | Use a named objective, expected outputs, constraints, and explicit hold conditions. Test with a steward who did not author the workflow. |
| OPS-002 | Invoke a model and distinguish proposal from verified output | DRAFT | Record provider/model where available; preserve raw proposal; run deterministic validation; do not equate model output with approval. |
| OPS-003 | Create and reopen a local investigation checkpoint | IMPLEMENTED_UNVERIFIED | Research Desk uses browser IndexedDB. Verify save, browser restart, reopen, and failure behavior. |
| OPS-004 | Export, transfer, and restore an investigation backup | IMPLEMENTED_UNVERIFIED | JSON backup and digest validation exist. Test on a second browser/device and document source quarantine/recheck behavior. |
| OPS-005 | Import and review external source material | IMPLEMENTED_UNVERIFIED | Imported sources are quarantined pending guarded processing. Test malformed, oversized, hostile, and mismatched-digest inputs. |
| OPS-006 | Review, hold, reject, and adjudicate a proposed change | PLANNED | Define authority, reviewer separation, rationale, evidence references, and appeal/reconsideration path under the Charter. |
| OPS-007 | Grant, inspect, expire, and revoke delegated access | PLANNED | Define identity proof, scope, expiry, revocation propagation, and audit records. |
| OPS-008 | Replace or disable an AI provider | PLANNED | Demonstrate provider replacement without changing canonical records, authority, or evidence status. |
| OPS-009 | Operate read-only/manual during total model outage | PLANNED | Conduct a continuity drill with model routes disabled and recover from a portable checkpoint. |
| OPS-010 | Exchange a research dossier between Hoshi and Lumen | PLANNED | Define and validate the shared exchange envelope, authenticated producer, replay controls, consumer validation, and human review boundary. |
| OPS-011 | Generate and review a visualization-grade CAD output | IMPLEMENTED_UNVERIFIED | Current prototype supports a bounded extruded plate and through-holes. Verify real model response, mesh rendering, STL export/re-import, and dimensions independently. |
| OPS-012 | Back up and restore institutional repositories and records | PLANNED | Establish canonical locations, backup cadence, access separation, integrity checks, and a witnessed restore test. |

## Procedure record template

For each procedure, record:

1. Procedure ID, version, owner, approval authority, and last reviewed date.
2. Preconditions, required permissions, and required inputs.
3. Numbered operator steps, with exact UI or repository locations.
4. Expected outputs and deterministic validation checks.
5. Failure modes, safe stop conditions, and recovery/rollback.
6. What must be recorded, where it is stored, and how it is cited.
7. Verification evidence: operator, date, environment, revision, outcome, and unresolved limitations.

## Immediate continuity work queue

1. Inventory every durable record currently stored only in browser IndexedDB or other client-local storage.
2. Identify the canonical institutional record locations and who can access them.
3. Design portable, versioned checkpoints with explicit provenance and integrity checks.
4. Test restore in a clean browser/profile and on a second device.
5. Define the Hoshi–Lumen exchange contract and prove authenticated intake without transferring authority.
6. Run a model-unavailability drill and document which operations remain possible.

**Non-negotiable boundary:** A hash proves byte identity, not truth. A signature proves origin under a trusted key, not truth or authority. A successful restore proves recoverability of the tested artifact, not completeness of the institution.
