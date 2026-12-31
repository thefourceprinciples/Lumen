# Veyra — Lumen Atelier experimental instrument

Run from repository root: `python -m unittest discover -s tests -p "test_veyra*.py" -v`.

Veyra is incorporated into Lumen under **Architect-Artisan (6) → Atelier · Veyra**. This directory is the canonical research implementation; this work extends the existing engine and adapter rather than creating a second platform.

## Foundational model

- `FOURCE_UFAP_V2.md` is the consolidated working specification preserving Fource's two research tracks, the original twelve UFAP parameters, and the multiplicative coherence expression. `FOURCE_FOUNDATIONS_V1.md` remains preserved as the historical baseline.
- `ufap.py` calculates the multiplicative UFAP product from four normalized caller-supplied values. Such arithmetic is explicitly labeled `calculated_unverified` and `unsubstantiated`; the module does not validate evidence or scoring rubrics.
- `world_spec.schema.json` defines a strict Draft 2020-12 World Specification contract. The Atelier adapter validates its bundled Experiment 009 specification against this schema before evaluating a design.
- `atelier.py` exposes the current Experiment 009 world metadata and UFAP assessment status through the existing bounded Atelier evaluation response.

## Existing engine

The deterministic 3x3 synthetic world uses four repeating phases, five component kinds, typed support and transport edges, bounded storage, shared per-phase transport capacities, three seed fixtures, and descriptive evaluation.

The engine is in `engine.py`. Use `seeds()`, `validate()`, `simulate()`, `evaluate()`, and `diversity()` from Python.

## Current model assumptions and limitations

- Coordinates are (x,y); row elevations are 75, 50, 15. The four phase coefficient tuples are recorded in `WORLD_SPEC.temporal_model.environmental_cycle`; they are arbitrary synthetic units, not calibrated physical measurements.
- Support is local (same or orthogonally adjacent cell); every component must connect to an anchor. Each connected support assembly permits four non-anchor components per anchor. This is a coarse load bound, not a force simulation.
- Transport is undirected; adjacent-cell links require a filament. Each link carries at most 10 units per phase, shared across resources and sources.
- Storage has separate 20-unit energy and nutrient capacities per chamber. Stores start empty. Membranes collect energy; submerged filters collect nutrients.
- Maintenance consumes energy at 0.5 per component per phase; unmet demand is reported, not lethal.
- Routing uses deterministic greedy shortest augmenting paths, ordered by node ID; it is not a global optimizer and can have order effects.
- Novelty compares exact typed, cell-preserving graph isomorphism, ignoring node IDs and edge ordering. Signatures are limited to eight nodes. These are structural, not semantic, measures.
- No mortality, nutrient consumption, physical flow mechanics, evolution, or feedback from organisms to the environment is modeled.

## UFAP interpretation

UFAP scores describe operational alignment only. They are not truth probabilities, physical quantities, or scientific validation. The Atelier adapter reports `not_assessed` unless a caller supplies all four normalized layer values. Supplied values produce only an unsubstantiated arithmetic calculation; the system never infers scores from simulation metrics.

## Experiment 009 status

Experiment 009 is a bounded foundational investigation, not a complete simulated universe. It still requires frozen splits, baselines, scoring protocol, reproducibility manifest, invariance review, and independent research review. Do not treat current fixtures as evidence of compositional generalization.

Run tests in CI and review numerical behavior before freezing a world version. A passing test establishes only the behavior covered by that test.

## UFAP conformance harness

- `ufap_conformance.py` provides deterministic reference checks for O1 state classification, O2 authority-declared objective locking, O3 bounded/versioned Fource Vectors, E3 Draft 2020-12 schema validation, H3 boundary checks, E4 settlement dispositions, and hash-linked provenance.
- `tests/test_veyra_ufap_conformance.py` exercises these contracts, including model self-authorization rejection, unknown-state preservation, boundary expansion attempts, settlement/authorization separation, and provenance tampering.
- The existing Atelier adapter exposes these selected checks through the authenticated, read-only `POST /atelier/veyra/conformance` endpoint. It cross-checks O1/O2/O3 identifiers, validates the supplied World Specification against the bundled schema, evaluates H3 boundaries, returns E4 disposition, and emits response-local hash-linked provenance.
- O2 records a human approval declaration but does not authenticate the person or credential. H3 checks a separately supplied policy but does not authenticate its source. Production identity, policy integrity, and execution enforcement remain external integration requirements.
- E4 always returns `execution_authorized: false`. A disposition is not permission to execute. No runtime executor is added by this harness.
- These are reference primitives and conformance tests, not a complete implementation of all twelve UFAP parameters, a production authorization service, or evidence that Fource is a physical law.
- `POST /atelier/veyra/review` recomputes a conformance assessment and validates a `UFAP_STEWARD_REVIEW_V1` record against its exact assessment digest. The record binds evidence references, limitations, actor attribution, decision, rationale, timestamp, and policy reference. It is returned as `RECORD_ONLY`: identity and policy authority are unauthenticated, evidence is not retrieved, and nothing is persisted or authorized.
- The strict review contract is published at `schemas/ufap_steward_review.v1.schema.json`; pure validation and canonical digest logic live in `core/ufap_steward_review.py`.
- The existing `LumenLedger` now stores typed steward review and revocation events in an append-only event chain alongside (not disguised as) CUC Delta Fragments. Authenticated routes commit reviews, append revocations, and retrieve verified history. Review and revocation records remain declarations only; no identity, institutional authority, or execution permission is inferred.
- The revocation contract is published at `schemas/ufap_steward_revocation.v1.schema.json`. The ledger verifies event hashes, sequence, review digests, revocation targets, and revocation uniqueness.

Run the complete Veyra test set with:

```bash
python -m unittest discover -s tests -p "test_veyra*.py" -v
```
