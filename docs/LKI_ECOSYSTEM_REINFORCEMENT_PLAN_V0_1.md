# LKI Ecosystem Reinforcement Plan

**Document:** LKI-ARCH-PLAN-001  
**Version:** 0.1.0  
**Status:** Proposed engineering plan; not an adopted Charter amendment, canonical ownership decision, or implementation claim.  
**Date:** 2026-12-28

## 1. Purpose

Stabilize the Living Knowledge Institute as an interoperable, evidence-aware knowledge institution. The goal is not to make every repository a monolith. The goal is to give each system a bounded responsibility, shared record contracts, explicit authority boundaries, reproducible verification, and recoverable data.

Distinguish observed repository behavior, proposed target designs, and verified behavior supported by identified tests or independent review. A passing build alone does not establish institutional or scientific validity.

## 2. Architectural principles

1. **Non-sovereignty:** models and automated systems may propose, retrieve, transform, test, and report; they do not grant themselves authority, certify their own claims, or authorize institutional policy.
2. **Evidence before interpretation:** primary sources, measurements, imported artifacts, model-generated synthesis, hypotheses, and steward decisions remain distinguishable.
3. **Fail closed:** missing, malformed, untrusted, out-of-scope, or contradictory inputs produce an explicit rejection or HOLD state.
4. **Provenance by construction:** durable records carry stable identity, version, source references, transformations, and integrity metadata.
5. **Reproducibility:** research and simulation results preserve exact inputs, configuration, code revision, environment, and outputs.
6. **Interoperability without forced consolidation:** repositories exchange versioned records through explicit contracts; implementation ownership is assigned only after review.
7. **Universal knowledge commons:** ordinary research outputs should be freely accessible, with carefully documented privacy, safety, security, and genuinely sensitive-information exceptions.
8. **Reversibility and continuity:** backups, exports, provider replacement, and recovery are tested rather than assumed.

## 3. Proposed system responsibilities

| System | Proposed responsibility | Boundary |
|---|---|---|
| LKI institutional layer | Charter, stewardship procedures, public-commons policy, canonical record lifecycle, institutional registry | Does not imply current ratification or authority beyond adopted instruments |
| Lumen | Steward interface, research coordination, model gateway, operational visibility, local workspaces and continuity | Model output remains a proposal; UI state is not automatically durable institutional truth |
| fource-md-kernel | Deterministic mandate, dossier, claim, provenance and physical-verification contracts | Verification is scoped to implemented tests and evidence |
| fource-cuc-core | Reusable Fource/CUC algebra, compiler, VM and computational primitives | Experimental mathematical definitions require specification and validation; no unsupported proof claims |
| Veyra | Deterministic simulation and controlled experimental comparisons | Synthetic simulation outcomes are not direct evidence of biological viability or general imagination |
| Hoshi / CUCFS | Durable knowledge storage, retrieval, deduplication, exchange and synchronization | Storage integrity and trust are separate; imported data does not inherit authority |

These assignments are proposed. The existing canonical ownership register and Charter process govern adoption.

## 4. Canonical institutional record model

Propose a versioned record envelope shared across repositories:
- record_id: stable, globally unique identifier.
- record_type: mandate, dossier, claim, evidence, source, experiment, run, result, decision, unknown, artifact, or review.
- schema_version: immutable contract version.
- created_at / updated_at: UTC timestamps.
- status: explicit lifecycle state; no implicit promotion.
- content_digest: digest of a precisely specified canonical serialization.
- provenance: creator or source, retrieval context, transformations, tool/model/provider metadata where relevant.
- relations: typed references such as supports, contradicts, derived_from, tests, supersedes, reviews, and belongs_to.
- scope: research, jurisdiction, environment, or intended use.
- limitations: known omissions, uncertainty, and unsupported interpretations.

This envelope is a proposal, not a replacement for existing v1 schemas. A compatibility crosswalk must be produced before migration.

### 4.1 Evidence and interpretation classes

Keep separate:
- primary witness or source record;
- measurement or observation;
- imported third-party artifact;
- deterministic verification result;
- model-generated synthesis;
- hypothesis or proposed explanation;
- independent review;
- steward decision.

A digest proves byte-level identity under a specified hash preimage; it does not prove truth, provenance authenticity, or scientific validity by itself.

### 4.2 Claim lifecycle

Retain the project's Q0–Q5 model as a governed lifecycle. Define entry criteria, required evidence, allowed transitions, hold reasons, and authorized human decision points. Q3–Q4 remain provisional where existing policy says so; Q5 promotion requires the distinct human authority already specified by project policy. A model cannot promote its own claim.

## 5. Lumen reinforcement work packages

### LUM-01 — provider configuration reliability
- Normalize absent, empty, and whitespace-only LUMEN_MODEL_PROVIDER values to auto.
- Preserve strict rejection of unsupported non-empty values.
- Test automatic provider priority and explicit provider credential requirements.
- Keep browser and Python provider routing documented as separate until a real shared gateway is implemented.

### LUM-02 — browser end-to-end reliability
- Repair the CAD E2E fixture to provide an explicit supported material key.
- Preserve strict CAD validation; never relax a contract check merely to make a fixture pass.
- Run the full browser suite and inspect all failures, not only the first.
- Add regressions for output scrolling, long content, narrow viewports, and error states.

### LUM-03 — heartbeat and operations
- Distinguish provider unavailability, configuration error, no-model mode, and successful model execution.
- Ensure an empty provider setting cannot crash the cycle.
- Record heartbeat provenance and status without implying repository mutations.
- Add timeout, retry, cancellation, and partial-failure tests.

### LUM-04 — model gateway contract
- Specify provider-neutral request and response types, explicit provider selection, automatic selection, timeout, retry, cancellation, and error semantics.
- Keep API credentials server-side or in approved secret storage; never embed provider secrets in browser assets.
- Record provider, model identifier, timestamp, request digest, and response digest where policy permits.
- Keep retrieved documents and repository content marked as untrusted data, not instructions.

### LUM-05 — archetype capability contracts
- Preserve the existing ten archetypes.
- Document their shared execution path and specialist-specific tools; do not represent them as independent reasoning engines.
- For each archetype define purpose, permitted tools, input evidence, required output structure, limitations, and escalation conditions.
- Test tool routing and output contracts rather than only prompt labels.

### LUM-06 — persistence and recovery
- Inventory browser IndexedDB, Python SQLite/ledger, remote Turso synchronization, and repository-held artifacts as distinct stores.
- Define which records are drafts, caches, checkpoints, quarantined imports, or durable institutional records.
- Test schema migration, duplicate detection, corruption handling, export/import, interrupted writes, and restore.
- Define conflict resolution and deletion/tombstone semantics before automatic synchronization.

## 6. fource-md-kernel reinforcement

### MDK-01 — contract inventory and ownership
- Map mandate, dossier, claim-ledger, and delta schemas to producers and consumers.
- Retain proposed ownership status until adoption and implementation evidence exist.
- Pin schema and implementation revisions in conformance evidence.

### MDK-02 — fail-closed verification
- Test missing, malformed, expired, revoked, out-of-scope, and unauthorized mandates.
- Test dossier-to-mandate identity and digest mismatches.
- Test unresolved claim references, duplicate identifiers, invalid provenance, and altered digests.
- Preserve distinct structural, semantic, and authority failures.

### MDK-03 — physical and numeric constraints
- Reject NaN and positive/negative infinity.
- Test units, dimensions, conversion boundaries, tolerances, and invalid ranges.
- Ensure physical verification reports assumptions and unsupported cases.

### MDK-04 — independent review
- Verify reviewer identity, scope, conflict status, and trust context.
- Keep review attestation distinct from truth and release authorization.
- Require explicit HOLD when review evidence is absent or invalid.

## 7. fource-cuc-core reinforcement

### CUC-01 — package and documentation
- Correct the README so it describes the actual Python package, CLI, public API, tests, and current limitations.
- Keep installation metadata and documentation consistent.

### CUC-02 — numerical boundary audit
- Audit numeric entry points for finite values and valid ranges, beginning with Phasor, phase wrapping, coherence/distortion mappings, and UnifiedCoherenceScore.
- Add tests for NaN, infinities, negative magnitudes, zero denominators, extreme values, and invalid exponents.
- Do not change formulas without a specification and compatibility review.

### CUC-03 — VM and compiler contracts
- Specify .cuc grammar, supported opcodes, operand types, errors, and versioning.
- Test malformed assembly, unknown opcodes, invalid numeric literals, missing operands, execution after HALT, and deterministic traces.
- Define instruction and resource limits before treating untrusted source as safe to execute.

### CUC-04 — cross-repository algebra conformance
- Compare overlapping implementations with md-kernel.
- Identify canonical ownership only after mathematical and software review.
- Create shared fixtures and test producer-consumer compatibility before consolidating code.

## 8. Veyra experimental integrity

### VEY-01 — experiment protocol freeze
- Version the world specification, parameters, initial state, rules, and run protocol.
- Record exact code commit, random seed where applicable, inputs, outputs, and hashes.
- Do not interpret a run until the protocol and acceptance criteria are frozen.

### VEY-02 — resource and invariance tests
- Expand node-order and edge-order invariance coverage.
- Test resource accounting, conservation assumptions, maintenance, storage, and transport.
- Add explicit ablations with predicted and observed effects.

### VEY-03 — scope and interpretation
- Record omitted mortality, nutrient consumption, and environmental feedback mechanisms.
- Distinguish structural novelty from a validated measure of creativity or imagination.
- Treat synthetic coefficients as synthetic unless calibrated against physical measurements.
- Keep Experiment 009 status explicit; do not describe it as conducted until a reproducible run artifact exists.

## 9. Hoshi / CUCFS storage and exchange

### HOS-01 — durability and recovery
- Benchmark write durability, retrieval, deduplication, indexing, and recovery against declared baselines.
- Test crashes, partial writes, interrupted sync, and replay.
- Document local/offline behavior and hosted-runner persistence limitations.

### HOS-02 — exchange protocol
- Specify record identity, schema negotiation, idempotency, replay protection, conflict handling, tombstones, and provenance preservation.
- Preserve non-transitive trust: data may be relayed without transferring the sender's authority.
- Quarantine unknown or malformed imports pending review.

## 10. Security and stewardship

- Threat-model prompt injection, poisoned sources, malicious files, compromised providers, credential leakage, and unauthorized repository writes.
- Apply least privilege to GitHub, provider credentials, and external integrations.
- Keep automated proposals separate from approvals, policy changes, and authority-bearing decisions.
- Pin and review CI actions and dependencies; minimize workflow token permissions.
- Preserve failed and superseded evidence; never silently erase contradictory records.
- Define backup, restore, provider replacement, and steward continuity drills.
- Treat policy adoption, release authorization, and claim promotion as human-governed actions.

## 11. Release and conformance gates

For each change, require:
1. source revision and scope identified;
2. relevant unit and integration tests pass;
3. negative and adversarial fixtures pass;
4. provenance and failure behavior reviewed;
5. cross-repository compatibility checked where applicable;
6. limitations documented;
7. human review and merge decision recorded.

A CI pass is evidence that a defined test suite passed at a revision. It is not a blanket claim of correctness, security, scientific validity, or institutional adoption.

## 12. Sequencing

**Wave 1 — restore reliable baseline**
- Lumen provider fallback and CAD E2E fixture.
- CUC-core README correction.
- Re-run affected workflows and capture results.

**Wave 2 — map contracts**
- Build repository capability/dependency matrix.
- Inventory canonical schemas, producers, consumers, and unresolved ownership.
- Record actual storage boundaries and model-provider routes.

**Wave 3 — harden core contracts**
- Numeric finite-value audit.
- Mandate/dossier/claim negative tests.
- VM/compiler grammar and resource limits.

**Wave 4 — establish institutional records and exchange**
- Canonical record envelope and crosswalk.
- Hoshi/CUCFS exchange and recovery tests.
- Lumen persistence and sync contracts.

**Wave 5 — reproducible research**
- Freeze Veyra experiment protocols.
- Run controlled experiments and ablations.
- Publish evidence-aware reports with explicit limitations.

## 13. Current evidence snapshot

- Lumen's latest inspected heartbeat run failed because an empty LUMEN_MODEL_PROVIDER value was rejected.
- Lumen's latest inspected browser E2E run had eight passing tests and one failing CAD test; the mock proposal omitted the required explicit material key.
- fource-cuc-core's current README contains workflow YAML, while pyproject.toml defines a Python package and fource-cuc CLI.
- fource-md-kernel already contains a proposed cross-repository conformance framework. Its stated status is proposed; no conformance level is inferred here.

This snapshot must be refreshed before release decisions. It is not a complete audit of all repositories.

## 14. Change control

This plan is a proposed engineering work program. It does not amend the Charter, ratify repository ownership, promote claims, authorize autonomous actions, or assert that proposed integrations already exist. Changes to institutional authority, public-commons policy, or the Charter require the applicable steward process.
