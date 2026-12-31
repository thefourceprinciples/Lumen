# LKI Visual Observatory — Implementation Status

**Architecture:** docs/LKI_VISUAL_OBSERVATORY.md  
**Scene contract:** LKI_SCENE_V1  
**Architectural home:** Lumen → Atelier / Visual Observatory

## Delivered foundation

- The shared Draft 2020-12 LKI_SCENE_V1 contract and its schema tests were merged in PR #96.
- The Garden-first Lumen experience was merged in PR #100.
- The native Hoshi Garden adapter and renderer are being introduced as the next implementation increment.

## Garden adapter scope

The first native Garden projection reads the published Hoshi Almanac snapshot at:

https://thefourceprinciples.github.io/hoshi-engine/data/almanac.json

It maps records to institutional Garden entities while preserving source record IDs, source labels, source status, timestamps, declared digest strings, synthesis text, and witness metadata.

Plot assignment follows the current Hoshi mapping rule:
- Source names containing civic or brownfield map to ZONE-300.
- Other sources, including missing source labels using Hoshi's default, map to ZONE-200.

The original source status remains unchanged. The separate garden_stage_projection field mirrors the Hoshi cloud-ingestion default: QUARANTINED maps to quarantined; other statuses map to rooted. This is a lifecycle projection, not an evidence-quality judgment.

The renderer is read-only. It uses text-only DOM insertion for source content, validates record identities and provenance references, and provides an explicit loading/failure/retry state. A failed snapshot request does not imply that Hoshi's local or cloud archive is offline.

## Explicitly not represented yet

The current published Almanac JSON does not provide complete Garden Plot/Tree/Trunk/Branch/Canopy anatomy or canonical Mycelial graph edges. The adapter does not fabricate these structures or infer lexical relationships as canonical Mycelium.

The current static snapshot is not a live SQLite connection. Its declared SHA-256 fields are preserved, but this adapter does not establish their digest scope or independently verify them. Witness references are retained as Hoshi-supplied metadata; their inclusion does not establish that they support a synthesis.

## Remaining implementation increments

1. **Veyra adapter:** map actual design inputs and deterministic engine outputs, including grid/environment state and phase metrics, into LKI_SCENE_V1.
2. **Chronovisor adapter:** map actual reconstruction outputs while preserving source/evidence distinctions, competing scenarios, and underdetermined regions. The current heuristic query output must not be presented as verified history.
3. **Shared scene renderer:** consolidate domain views around a renderer lifecycle, source inspector, temporal controls, and scientific/immersive profiles.
4. **Replay and export:** add reproducibility manifests and a replaceable high-fidelity/video backend only after scene identity and replay contracts are tested.

No renderer, adapter, or export is permitted to mutate canonical records, promote claims, or bypass source-owner review and persistence boundaries.
