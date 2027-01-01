# Experiment 010 — The Residual Universe

Status: exploratory structural prototype, not a validated cosmological model.

## Question
What survives explicit removal of components and their incident relationships?
Can the surviving structure alone constitute a valid Veyra organism?

## Protocol
1. Begin with a valid bounded Veyra organism (at most eight nodes).
2. Specify node IDs to remove. Remove their incident edges as well.
3. Capture the residual graph and its canonical SHA-256 digest.
4. Reconstitute only the surviving graph, using the existing Veyra validator.
5. Compare typed, cell-preserving structural equivalence with the original.

The original digest is provenance only; it is not supplied to reconstruction.
No seed fixture or original graph is consulted by reconstitution. A valid
residual is not necessarily an exact recovery. An invalid residual is not
silently repaired. The digest detects changes when compared with a trusted
reference; it does not authenticate the source.

## Controls
- No removal: exact structural recovery.
- Partial removal: residual may remain valid, without exact recovery.
- Anchor removal: residual may fail validation.
- Total removal: no valid organism remains.
- Removal order: identical residual and digest.

## Scope
This is graph deletion, not physical dissolution. It does not model energy
withdrawal, resource state, entropy, spacetime, spontaneous regeneration,
or a minimum sufficient generative substrate. The existing engine's rules
remain available during validation; their persistence must not be mistaken
for persistence of the simulated organism. No conclusion about cosmology,
consciousness, theology, or Fource follows from this prototype.

Experiment 009 remains unchanged and independently subject to review.
Future extensions require separate controls for stored resources, surviving
rules, structural information, and reconstruction mechanisms.

## Run
From the repository root:

```sh
python -m unittest discover -s tests -p "test_veyra_experiment_010.py" -v
```

The existing Veyra test workflow covers this module and its tests on PRs.
The module is intentionally not exposed through the browser or API yet.
