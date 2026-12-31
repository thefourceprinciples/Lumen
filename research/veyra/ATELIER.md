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

Read `FOURCE_FOUNDATIONS_V1.md` for the foundational definitions, two separate
Fource research tracks, UFAP's twelve parameters, the coherence equation,
research principles, and Veyra's epistemic boundaries.

The existing adapter exposes the current Experiment 009 world metadata. UFAP
is reported as `not_assessed` unless all four normalized layer scores
(O, E, H, X) are explicitly supplied in `ufap_assessment`. Missing values
are never inferred from organism metrics. The coherence product is an
operational alignment score, not a probability of truth or physical validation.

The Draft 2020-12 World Specification contract is
`world_spec.schema.json`. The current Experiment 009 metadata is a draft;
it does not claim that every required world detail has been frozen or validated.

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

## Visual Observatory integration

Veyra's visualization contract is shared with Chronovisor and the LKI Garden:
`docs/LKI_VISUAL_OBSERVATORY.md` defines the hybrid rendering architecture and
`schemas/lki_scene.v1.schema.json` defines `LKI_SCENE_V1`.

The first Veyra visualization adapter must project actual world metadata and
recorded engine states into this contract. Veyra scenes must remain classified
as `computational_model`; synthetic units and current model limitations must
remain visible. Scientific and immersive presentation profiles use the same
scene data. Immersive presentation may change rendering style, never epistemic
status, source visibility, or simulation results.

This contract increment does not yet implement a renderer or claim a live
CUCFS connection.
