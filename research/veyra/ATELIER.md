# Atelier · Veyra v0.1

## Entry point
In the Lumen Observatory select Architect-Artisan (6), then Atelier · Veyra.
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

## Boundary
The browser is the interface; the Python adapter runs the deterministic world.
The API provides example and evaluation endpoints under /atelier/veyra.
Evaluation accepts at most eight nodes and twelve cycles, validates the design,
and returns metrics against the three fixed seeds. Invalid designs return errors.
No evaluation writes the ledger, pushes to GitHub, or starts a research sweep.
The design digest identifies the submitted ordered JSON representation, not a
canonical graph identity. Graph novelty is a separate metric.

## Limitations and release gate
The engine is a synthetic model, not evidence of consciousness or imagination.
Routing depends on node IDs; nutrients are not consumed; mortality and feedback
are absent. The model proposal is not an independent evaluator. The deterministic
metrics are descriptive and do not constitute independent scientific review.
Experiment 009 still requires frozen splits, baselines, scoring, and a review.
Verify CI, browser/runtime connectivity, model proposal behavior and failure
handling before merging. The separate Python cognitive kernel is not yet
automatically dispatching this instrument. No autonomous loop is enabled.
