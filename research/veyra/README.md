# Veyra Phase 1.1: standalone world engine

Run from repository root: `python -m unittest discover -s tests -p test_veyra.py -v`.
No third-party dependencies or Lumen core changes are required.

## Scope
A deterministic 3x3 synthetic world with four repeating phases, five component kinds,
three executable seed fixtures, typed support and transport edges, bounded storage,
shared per-phase transport capacities, and independent descriptive evaluation.
The engine is in `research/veyra/engine.py`. Use `seeds()`, `validate()`,
`simulate()`, `evaluate()` and `diversity()` from Python.

## Model assumptions
- Coordinates are (x,y); row elevations are 75, 50, 15. Cycle coefficients are
  arbitrary synthetic units, not calibrated physical measurements.
- Support is local (same or orthogonally adjacent cell); every component must
  connect to an anchor. Each connected support assembly permits four non-anchor
  components per anchor. This is a coarse load bound, not a force simulation.
- Transport is undirected; adjacent-cell links require a filament. Each link
  carries at most 10 units per phase, shared across resources and sources.
- Storage has separate 20-unit energy and nutrient capacities per chamber.
  Stores start empty. Membranes collect energy; submerged filters collect nutrients.
  Acquisition is limited by storage and routing. Maintenance consumes energy
  at 0.5 per component per phase; unmet demand is reported, not lethal.
- Routing uses deterministic greedy shortest augmenting paths, ordered by node ID;
  it is not a global optimizer and competing sources can have order effects.
- Novelty compares exact typed, cell-preserving graph isomorphism, ignoring node
  IDs and edge ordering. Signatures are limited to eight nodes. Diversity is
  distinct signatures divided by batch size. These are structural, not semantic,
  measures. The evaluator reports maintenance and acquisition, not a scientific
  creativity score or proof of survival.
- No mortality, nutrient consumption, mechanics of flow, evolution, or feedback
  from organisms to the environment is modeled.

## Verification and next gate
Unit tests cover seed validity, environment, support and transport rejection,
resource accounting, shared capacity, graph relabeling and nutrient collection.
This is a new standalone implementation of the Phase 1.1 specification; the
previous downloadable prototype was not available for a line-by-line port.
Run tests in CI and review numerical behavior before freezing a world version.
Experiment 009 is NOT run: training splits, held-out tasks, baselines, scoring
protocol, reproducibility manifest and Lumen integration remain separate work.
Do not treat these fixtures as evidence of compositional generalization.
