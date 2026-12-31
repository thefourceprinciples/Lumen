# Veyra — Lumen Atelier experimental instrument

Run from repository root: `python -m unittest discover -s tests -p "test_veyra*.py" -v`.

Veyra is incorporated into Lumen under **Architect-Artisan (6) → Atelier · Veyra**. This directory is the canonical research implementation; this work extends the existing engine and adapter rather than creating a second platform.

## Foundational model

- `FOURCE_FOUNDATIONS_V1.md` defines the two Fource research tracks, foundational terminology, all twelve UFAP parameters, epistemic boundaries, Veyra's experimental responsibilities, and acceptance criteria.
- `ufap.py` computes the multiplicative UFAP coherence score from four explicit normalized layer assessments. Missing assessments remain unavailable; they are not imputed.
- `world_spec.schema.json` defines the Draft 2020-12 World Specification contract.
- `atelier.py` exposes the current Experiment 009 world metadata and UFAP assessment status through the existing bounded Atelier evaluation response.

## Existing engine

The deterministic 3x3 synthetic world uses four repeating phases, five component kinds, typed support and transport edges, bounded storage, shared per-phase transport capacities, three seed fixtures, and descriptive evaluation.

The engine is in `engine.py`. Use `seeds()`, `validate()`, `simulate()`, `evaluate()`, and `diversity()` from Python.

## Current model assumptions and limitations

- Coordinates are (x,y); row elevations are 75, 50, 15. Cycle coefficients are arbitrary synthetic units, not calibrated physical measurements.
- Support is local (same or orthogonally adjacent cell); every component must connect to an anchor. Each connected support assembly permits four non-anchor components per anchor. This is a coarse load bound, not a force simulation.
- Transport is undirected; adjacent-cell links require a filament. Each link carries at most 10 units per phase, shared across resources and sources.
- Storage has separate 20-unit energy and nutrient capacities per chamber. Stores start empty. Membranes collect energy; submerged filters collect nutrients.
- Maintenance consumes energy at 0.5 per component per phase; unmet demand is reported, not lethal.
- Routing uses deterministic greedy shortest augmenting paths, ordered by node ID; it is not a global optimizer and can have order effects.
- Novelty compares exact typed, cell-preserving graph isomorphism, ignoring node IDs and edge ordering. Signatures are limited to eight nodes. These are structural, not semantic, measures.
- No mortality, nutrient consumption, physical flow mechanics, evolution, or feedback from organisms to the environment is modeled.

## UFAP interpretation

UFAP scores describe operational alignment only. They are not truth probabilities, physical quantities, or scientific validation. The Atelier adapter reports `not_assessed` unless a caller supplies all four explicit normalized layer scores. The system never infers a score from simulation metrics.

## Experiment 009 status

Experiment 009 is a bounded foundational investigation, not a complete simulated universe. It still requires frozen splits, baselines, scoring protocol, reproducibility manifest, invariance review, and independent research review. Do not treat current fixtures as evidence of compositional generalization.

Run tests in CI and review numerical behavior before freezing a world version. A passing test establishes only the behavior covered by that test.

## Visualization contract

The shared LKI Visual Observatory architecture is specified in
`docs/LKI_VISUAL_OBSERVATORY.md`. Its renderer-independent interchange schema
is `schemas/lki_scene.v1.schema.json` (`LKI_SCENE_V1`). Veyra is the first
planned scene-adapter target. Scene projection must use actual engine state
and retain `computational_model` classification, synthetic-unit limitations,
and source artifact references. The renderer is read-only and does not alter
the simulation ledger.
