# Lumen Steward Interface and Continuity Model

**Status:** Adopted target interface model; implementation is staged. This document describes the intended operating model, not a claim that every capability is already implemented.  
**Purpose:** Make the Living Knowledge Institute operable and intelligible to its human steward without dependence on any single AI model, provider, or conversational history.

## 1. Design principle

The steward should not have to manage the institution by remembering everything, interpreting hidden status signals, or trusting an AI's account of its own work. Lumen should expose the institution's actual state through durable records, explicit permissions, visible uncertainty, and reversible actions.

The interface is a control surface for human stewardship, not a throne for an AI and not a substitute for the Charter.

## 2. The steward's home view

The proposed home view has five persistent areas:

1. **Institution map** — repositories, services, canonical documents, owners, dependencies, current operational state, and known gaps.
2. **Work in progress** — active investigations, experiments, CAD designs, assigned agents, current step, last durable checkpoint, and next proposed action.
3. **Knowledge and evidence** — claims, sources, evidence records, uncertainty, disagreements, falsifiers, review status, and provenance.
4. **Steward decisions** — pending approvals, conflicts of interest, access changes, releases, delegations, revocations, and recorded rationale.
5. **Operations and continuity** — backups, restore checks, model/provider health, local/offline readiness, credential status (never secret values), service health, and recovery instructions.

Every status must link to the underlying record or test that supports it. A model-generated status is labeled as a proposal until independently checked.

## 3. A consistent work-item view

Every durable work item should show:

- What is being attempted and why.
- The exact source specification and its digest.
- Which model, tools, code revision, and data were used.
- Generated outputs and validation results.
- What is known, inferred, assumed, disputed, or unknown.
- What failed or was not attempted.
- Who or what performed each action.
- What remains for independent review or human adjudication.
- The last recoverable checkpoint and the next safe action.

A digest establishes artifact identity, not truth. A signature establishes origin under a configured key, not truth or authority. A successful schema check establishes structural conformance, not evidence quality.

## 4. Authority and action boundaries

The interface must make these distinctions visible:

- **Propose:** an AI or human may suggest a design, claim, plan, or change.
- **Validate:** deterministic checks evaluate structure and explicit constraints.
- **Review:** an independent reviewer examines the work and records limitations.
- **Adjudicate:** an authorized human makes the institutional decision where one is required.
- **Execute:** a separately authorized service performs a bounded action.
- **Revoke:** an authorized steward can suspend or withdraw a delegation or permission.

No AI may grant itself authority, certify its own work, silently promote a claim, or convert a generated CAD preview into manufacturing approval. No approval should be inferred from silence.

## 5. Continuity if an AI provider disappears

The institution must not rely on a particular model's memory, personality, API, or continued availability.

Required continuity properties:

- Canonical records live in version-controlled repositories or documented, exportable stores—not only in chat history or browser-local storage.
- Work checkpoints are portable, versioned, and readable without an AI.
- Each workflow has a human-readable procedure and a deterministic validation path where practical.
- Model providers are adapters. Replacing one must not change institutional ownership, evidence status, or human authority.
- The steward can export the full institutional record, inspect source and schemas, restore from backup, rotate credentials, disable model access, and continue read-only or manual operation.
- Recovery instructions identify the human actions required; no agent is assumed to be available to perform its own recovery.
- Secrets remain outside repositories and exported public artifacts.

A continuity drill should periodically simulate total model unavailability: disable model routes, recover a checkpoint, inspect a work item, run deterministic checks, and document which tasks still require human expertise or a replacement tool.

## 6. Stewardship interaction model

The interface should favor a small number of clear actions:

- **Review** — inspect a proposed change or decision with its evidence and consequences.
- **Approve** — authorize a narrowly described action, with scope and expiry.
- **Hold** — pause when evidence, authority, or validation is incomplete.
- **Reject** — decline with a recorded reason.
- **Revoke** — withdraw a prior permission or delegation.
- **Export / Restore** — preserve and recover institutional state.
- **Inspect** — open the source record, schema, test, commit, or provenance chain.

High-consequence actions require a preview of exactly what will happen, the affected resources, the authority being exercised, and the rollback or recovery path.

## 7. Delivery horizons

### Horizon 1 — Immediate

- Remove distracting or redundant controls.
- Make the main workbench legible.
- Show current task, model/provider route, validation status, and durable checkpoint.
- Provide a basic CAD request → structured proposal → validation → 3D preview path.
- Label browser-local state and unconfirmed remote writes honestly.

### Horizon 2 — Operational stewardship

- Build the institution map and pending-decision queue.
- Unify work-item records across Lumen, Hoshi, and the kernel contracts.
- Add explicit access/delegation records and revocation.
- Add export, restore, and continuity drills.
- Surface repository and service health without implying that a green CI badge validates scientific claims.

### Horizon 3 — Distributed institution

- Support multiple human stewards with distinct roles and review separation.
- Support local-first nodes and voluntary authenticated exchange.
- Preserve non-transitive trust: information may travel without authority travelling with it.
- Enable independent implementations and external audits.
- Make governance changes reviewable, versioned, and reversible under the Charter.

## 8. First CAD workflow boundary

The initial CAD experiment is intentionally narrow: one extruded rectangular plate with bounded dimensions and optional through-holes, rendered as a mesh and exportable as STL. The model proposes a structured specification; a deterministic validator rejects unsupported or malformed geometry; the browser renderer visualizes accepted geometry.

This is not native parametric CAD, STEP/IGES, a validated engineering analysis, a tolerance drawing, a material certification, or manufacturing authorization. Those capabilities require separate engineering work and review.

## 9. Gradually developed operating procedures

Maintain the procedure register in `docs/OPERATING_PROCEDURES_REGISTER.md`. Each procedure advances through explicit states: `PLANNED`, `DRAFT`, `IMPLEMENTED_UNVERIFIED`, `VERIFIED`, or `RETIRED`. A procedure is not `VERIFIED` until its steps have been exercised and evidence is linked. Keep the steps human-readable and usable without an AI.

The first implementation priority is continuity: map browser-local records, establish portable checkpoints and tested restore, then establish the authenticated Hoshi–Lumen exchange. Do not treat a browser-local IndexedDB record or a successful export as a shared institutional archive.

## 10. Acceptance criteria for the steward interface

The design is not complete until a human steward who did not build the software can:

1. Identify what is operational, broken, proposed, disputed, and unknown.
2. Find the source record behind every important status.
3. Recover a work item from a durable checkpoint.
4. Replace or disable the current AI provider without losing institutional records.
5. Inspect, approve, hold, reject, or revoke a bounded action.
6. Export and restore the institution's records using documented procedures.
7. Continue essential read-only and review work when all AI services are unavailable.

The interface should reduce the cognitive burden of stewardship. It must not turn stewardship into an obligation to supervise opaque autonomous processes.
