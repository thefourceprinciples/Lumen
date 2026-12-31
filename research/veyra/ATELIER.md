# Atelier · Veyra v0.2

## Architectural home

Veyra is part of the existing Lumen Observatory architecture: select **Architect-Artisan (6) → Atelier · Veyra**. The canonical implementation lives in `research/veyra/`. This is an extension of that instrument, not a separate Veyra platform or parallel interface.

## Entry point and operation

Start the Lumen FastAPI runtime from the repository root with
`uvicorn api.server:app --host 127.0.0.1 --port 8000` (install the repository's
Python dependencies first). Enter the runtime URL in the dialog; if
LUMEN_API_TOKEN is configured, enter that token. It is held only in the dialog
and cleared on close. The runtime's existing origin and authentication rules
apply. A static page alone cannot execute the Python engine.

Load a seed control, edit its JSON, or enter an objective and request a proposal
using the existing Architect model route. Review the proposed JSON before
explicitly evaluating it. Model access uses the existing Observatory provider
configuration. The adapter does not automatically run generated proposals.

## Fource foundations and UFAP

Read `FOURCE_UFAP_V2.md` for the consolidated working specification. It preserves the original Fource foundations, two independent research tracks, all twelve canonical UFAP parameters, and the multiplicative coherence expression. `FOURCE_FOUNDATIONS_V1.md` remains the historical baseline.

The existing adapter validates its bundled Experiment 009 World Specification against `world_spec.schema.json` before evaluating a design. The schema requires complete nested ontology, spatial, temporal, boundary, observable, intervention, and provenance structures. The current environment phase coefficients are recorded in the specification.

UFAP is `not_assessed` unless all four normalized layer values (O, E, H, X) are supplied. Supplied values yield only a `calculated_unverified` arithmetic result with `assessment_status: unsubstantiated`; evidence, rubric validity, and assessor independence are not verified. Missing values are never inferred from organism metrics.

The Draft 2020-12 World Specification contract is `world_spec.schema.json`. The current Experiment 009 metadata remains a draft; structural schema validity does not mean the world has been frozen, scientifically validated, or independently replicated.

## Boundary

The browser is the interface; the Python adapter runs the deterministic world.
The API provides example and evaluation endpoints under `/atelier/veyra`.
Evaluation accepts at most eight nodes and twelve cycles, validates the design,
and returns descriptive metrics. Invalid designs return errors.
No evaluation writes the ledger, pushes to GitHub, or starts a research sweep.
The design digest identifies the submitted normalized JSON representation, not
a canonical graph identity. Graph novelty is a separate metric.

## Limitations and release gate

The engine is a synthetic model, not evidence of consciousness, imagination,
or a new physical principle. Routing is greedy and node-ID dependent; nutrients
are acquired but not consumed; mortality and environmental feedback are absent.
The model proposal is not an independent evaluator. Deterministic metrics are
descriptive and do not constitute independent scientific review.

Experiment 009 still requires frozen splits, baselines, scoring, invariance
review, and a reproducibility manifest. Verify CI, browser/runtime connectivity,
model proposal behavior, schema validation, and failure handling before
merging. No autonomous loop is enabled.
