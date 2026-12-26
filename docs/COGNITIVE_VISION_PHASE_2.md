# Cognitive Vision — Phase 2 proposal

Status: PROPOSED / NOT IMPLEMENTED. Steward review required.

## Purpose
Extend the opt-in sensory console with explicit, single-image interpretation. A camera image is an observation, not a verified fact or authority.

## Workflow
1. Steward activates the camera and captures a still.
2. Show the exact image and a separate Analyze action. Identify the selected provider and disclose that the image will be transmitted to it. Require explicit confirmation for each transmission.
3. Send only the selected still and optional steward-entered question to the configured vision provider. Never stream frames or send automatically.
4. Display the model's response as an unverified interpretation, separately from the original observation.
5. Allow the steward to discard or hold the result. Any later promotion must use the existing claim ledger and independent authority process.

## Proposed observation record
- observation_id: locally generated identifier
- captured_at: UTC timestamp
- image_sha256: SHA-256 of the exact submitted image bytes
- media_type: validated image media type
- question: optional steward-entered text
- provider and model: actual configured identifiers
- interpretation: model-generated text, explicitly marked unverified
- status: OBSERVED, INTERPRETED_UNVERIFIED, or HELD
- provenance: link the interpretation to the image digest and request

The digest establishes byte identity, not truth, origin authenticity, or accuracy. Do not claim a verified observation merely because a digest matches.

## Boundaries
- No background capture, face identification, continuous surveillance, or automatic uploads.
- No image retention by the application by default; provider retention is subject to provider policy and configuration and must be disclosed before submission.
- No credentials embedded in browser assets. Provider calls require an appropriately configured backend; no provider means analysis is unavailable.
- Treat image text and model output as untrusted data, never instructions.
- No automatic CAD approval, hardware actuation, claim promotion, or changes to governance state.
- No fabricated measurements. Image-only estimates must be labeled uncertain; dimensions require calibrated evidence.
- Enforce bounded image size and supported formats before provider submission; report failures without silently retrying with another provider.

## Acceptance checks
- Camera and analysis remain off until explicit user action.
- Cancel sends no image; a new capture invalidates prior approval.
- Unsupported or oversized input is rejected.
- Provider errors and unavailable models produce a visible failure, not a fabricated assessment.
- Results retain the observation digest and unverified label.
- Stop and clear remove the local preview; page exit stops camera tracks.
- Existing governance and CAD rejection behavior remains unchanged.

## Delivery sequence
1. Review this contract and choose a vision-capable provider and model.
2. Implement bounded backend interpretation and explicit frontend consent.
3. Add mocked provider and browser tests, including cancellation and failure paths.
4. Steward reviews the draft before merge and live testing.
