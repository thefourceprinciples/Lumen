# LKI Visual Observatory — Implementation Status

**Architecture:** [LKI Visual Observatory](LKI_VISUAL_OBSERVATORY.md)  
**Scene contract:** `LKI_SCENE_V1` (Draft 2020-12)  
**Architectural home:** Lumen → Atelier / Visual Observatory

## Delivered foundation

- The shared `LKI_SCENE_V1` schema and conformance tests were merged in Lumen PR #96.
- The Garden-first Lumen shell and native Hoshi bridge renderer were merged in Lumen PR #100 and PR #103.
- Hoshi's append-only Garden growth-event ledger, persistent relationship proposals, and read-only scene bridge were merged in Hoshi PR #11.

## Current integration

Lumen PR #107 adds a Hoshi bridge adapter that projects source records, Plot groupings, and explicit relationship proposals into `LKI_SCENE_V1`.

The adapter:
- Preserves Hoshi `framework_id` as a Hoshi-local source reference; it does not fabricate canonical LKI record IDs.
- Preserves backend-live versus standalone-cache mode.
- Preserves explicit relationship source types, review states, descriptions, evidence references, and provenance.
- Marks unreviewed relationship proposals with `unknown` epistemic status.
- Distinguishes unavailable relationship data from an available empty graph.
- Rejects duplicate source identities, duplicate relationship identities, malformed references, and unresolved relationship endpoints.
- Keeps the projection read-only and presentation-only.

## Validation

On the current PR #107 head:
- Lumen Core CI passed, including **220 tests** and 16 subtests.
- Lumen Browser E2E passed, **13 tests**.
- JavaScript syntax and existing Node conformance checks passed.

PR #107 remains a draft and is not merged.

## Explicit limitations

- Hoshi growth-event history exists in the Hoshi archive, but is not yet included in the Garden bridge scene. No temporal replay or complete Tree-ring history is claimed.
- The current scene is a projection of Garden records and explicit relationship proposals; it does not yet model independently addressable Trunks, Branches, or Canopy Blossoms.
- Plot grouping and tree glyph placement are presentation constructs, not measures of truth, importance, confidence, or authority.
- The native renderer remains a browser-native SVG view; optional high-fidelity rendering is not yet implemented.
- Veyra and Chronovisor scene adapters are not yet implemented.

No renderer, adapter, or export may mutate canonical records, accept relationship proposals, promote claims, or bypass source-owner review and persistence boundaries.
