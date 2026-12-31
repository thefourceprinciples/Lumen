# LKI Visual Observatory — Architecture & Integration Specification

**Status:** Approved architecture baseline; shared contract merged; domain adapters and renderer in staged implementation  
**Contract:** `LKI_SCENE_V1`  
**Architectural home:** Lumen → Atelier / Visual Observatory  
**First native projection:** Hoshi Garden; subsequent adapters: Veyra and Chronovisor

## 1. Purpose

The LKI Visual Observatory is a shared visualization and rendering capability for:
- **Chronovisor:** evidence-aware historical and causal reconstructions.
- **Veyra:** replayable visual projections of deterministic computational experiments.
- **LKI Garden:** navigable representations of knowledge artifacts, projects, evidence, and relationships across the institute.

It is not a new knowledge store, research authority, or independent simulation engine. It consumes identified source artifacts and emits derived visual artifacts while preserving the distinction between source evidence, interpretation, simulation, and presentation.

## 2. Foundational architecture

The selected architecture is hybrid:

1. **Lumen / Atelier** provides the user-facing workbench and orchestration.
2. **LKI_SCENE_V1** is the renderer-independent interchange contract.
3. **Browser renderer** is the default interactive renderer, designed for progressive loading and ordinary browser deployment.
4. **Optional high-fidelity renderer** consumes the same scene contract for advanced lighting, materials, animation, and documentary-quality video.
5. **CUCFS / LKI artifact services** remain responsible for source artifact identity, storage, provenance, and governed persistence. The renderer does not replace or bypass those services.

A renderer adapter may transform a scene into renderer-specific resources, but it must not change the scene's epistemic classifications or source references.

## 3. Shared scene contract

A scene contains:
- Stable scene identity and schema version.
- Domain and reality-status classification.
- Spatial reference and temporal model.
- Entities and typed relationships.
- Per-entity epistemic classification and provenance references.
- Scene-level source artifact references and limitations.
- Two presentation profiles: scientific and immersive.
- Optional domain-specific payloads that remain owned by their originating domain.

The common entity model is intentionally modest. Chronovisor claims, Veyra organisms, and LKI knowledge artifacts may share geometry and relationship primitives, but their domain semantics remain distinct in `domain_data`. Domain adapters and domain-specific schemas remain authoritative for those payloads.

### Required domain mappings

| Domain | Scene projection |
|---|---|
| Chronovisor | Historical places, structures, events, states, timelines, claims, evidence, competing scenarios |
| Veyra | World geometry, organisms/components, environment, resources, simulation steps, interventions, outcomes |
| LKI Garden | Projects, research artifacts, claims, evidence, experiments, dependencies, mycelial relationships |

## 4. Scientific and immersive presentation

Both modes render the **same underlying scene data**. They are presentation profiles, not separate datasets.

### Scientific mode
- Prioritizes numerical values, units, source inspection, uncertainty, state labels, and reproducibility.
- Makes epistemic classifications visible.
- Supports timeline/state inspection and comparison.
- Avoids visual effects that imply unsupported precision or certainty.

### Immersive mode
- May add cinematic lighting, materials, camera movement, narration, spatial audio, and guided exploration.
- Must preserve visible access to epistemic status and source inspection.
- Must not silently omit disputed, inferred, simulated, unknown, or missing regions.
- Must not alter source data, simulation state, confidence, or claim status.

A visual style is never evidence. A renderer cannot promote a claim, observation, simulation result, or reconstruction.

## 5. Epistemic and provenance safeguards

1. **Evidence/interpretation separation:** primary witnesses, derived synthesis, inference, simulation, and unknowns remain distinguishable.
2. **No visual promotion:** geometry, photorealism, lighting, narration, and animation cannot change evidentiary status.
3. **Unknowns remain visible:** missing or underdetermined regions may be represented as gaps, ranges, outlines, or explicit unknown markers; they must not be silently filled.
4. **Competing scenarios remain parallel:** Chronovisor alternatives must not be blended into one apparently settled reconstruction.
5. **Simulation is labeled:** Veyra outputs are computational model states, not physical observations.
6. **Read-only by default:** rendering and replay do not mutate source records or simulation ledgers.
7. **Traceable exports:** each export carries a manifest identifying scene ID/digest, source artifact references, renderer and version, profile, settings, and output digest when available.
8. **Integrity is not validation:** hashes establish identity/integrity only; they do not establish truth or independent verification.

## 6. Time, replay, and reproducibility

The scene contract separates:
- **Source time:** historical, observed, or recorded time represented by the source.
- **Model time:** simulation steps or internal model progression.
- **Presentation time:** playback position and camera/narration timing.

These clocks must not be conflated. A replay must identify the source state sequence and the adapter version used to construct it. For Veyra, the preferred first demonstrator is replay from recorded deterministic engine states, not an independently animated approximation.

Reproducibility claims must state their scope. Exact frame equality may depend on renderer, hardware, driver, and asset versions; otherwise the project should define bounded visual tolerances and separately verify that the underlying scene data is identical.

## 7. Renderer interface and backend strategy

The renderer interface should expose a small stable lifecycle:
- validate and load a scene;
- create/update/dispose a scene view;
- seek or replay a declared temporal sequence;
- inspect an entity and its provenance;
- capture a frame or submit a render job;
- emit a render manifest.

The browser renderer is the first implementation target. The high-fidelity backend is optional and replaceable. No domain engine should import renderer-specific APIs.

The browser renderer may use DOM, SVG, Canvas, or Three.js according to the needs of each scene. Three.js is already present in the Lumen repository and remains a candidate for geometry-heavy views, subject to an implementation audit. The contract does not mandate Three.js or any specific cinematic engine. The first Hoshi Garden projection is a read-only DOM-based view over the published Almanac JSON snapshot; it is not a live SQLite connection and does not fabricate missing Tree anatomy or Mycelial edges.

## 8. Video and export model

Video production is a capability of the Observatory, not the definition of the Observatory. A render job should specify:
- scene identity and source digest;
- selected presentation profile;
- camera path and shot sequence;
- playback interval and time mapping;
- output resolution, frame rate, and format;
- narration, captions, and annotations as separately identified assets;
- renderer/backend version and render settings.

An export manifest must distinguish source scene artifacts from derived media assets. Audio, narration, captions, and artistic overlays must not be misrepresented as source evidence.

## 9. Initial delivery sequence

### Increment 1 — Contract and governance (merged)
- Publish this architecture specification.
- Add the Draft 2020-12 LKI_SCENE_V1 schema.
- Add schema conformance tests.
- Link Veyra, Chronovisor, and Garden documentation to the common contract.

### Increment 2 — Hoshi Garden adapter and native projection (current implementation phase)
- Consume the published Hoshi Almanac snapshot.
- Preserve record identity, source metadata, source status, timestamps, declared digest strings, synthesis, and witness metadata.
- Render a read-only Garden projection with explicit loading, failure, retry, and direct-open behavior.
- Do not fabricate missing Plot/Tree anatomy or canonical Mycelial relationships.
- Validate generated scenes against LKI_SCENE_V1 and test provenance resolution.

### Increment 3 — Veyra scene adapter
- Map actual Veyra design inputs and deterministic engine outputs into the scene contract.
- Include the 3×3 world grid, environmental phase states, component topology, and recorded metrics.
- Preserve synthetic units, engine/world-spec versions, limitations, and simulation status.
- Add deterministic adapter tests and schema-validated fixture scenes.

### Increment 4 — Chronovisor scene adapter
- Map structured reconstruction outputs, source/evidence references, temporal anchors, and competing scenarios.
- Preserve primary witness, derived synthesis, inference, dispute, and underdetermined states.
- Do not present heuristic token extraction or unreferenced hypotheses as verified historical events.
- Add negative tests for missing provenance and unsupported certainty.

### Increment 5 — Shared browser renderer and profiles
- Consolidate the domain projections behind a common renderer lifecycle.
- Add entity/source inspection, timeline/state controls, and scientific/immersive profiles.
- Ensure both profiles consume the same scene data and preserve epistemic overlays.
- Keep renderer actions read-only with respect to canonical domain stores.

### Increment 6 — Optional high-fidelity rendering and video
- Add a replaceable render backend, camera sequencing, narration, and export manifests.
- Preserve exact scene/source digests and distinguish source evidence from derived media.
- Add replay and export reproducibility checks before release.

## 10. Non-goals for this increment

This first increment does not claim that a renderer, CUCFS integration, video pipeline, or live Chronovisor/Veyra adapter has been implemented. It establishes the shared contract and governance boundary before implementation. No scene is persisted as canonical knowledge merely because it has been rendered.

## 11. Acceptance criteria

- The schema is valid Draft 2020-12 and rejects undeclared top-level/entity fields.
- Every entity carries at least one provenance reference and an epistemic classification.
- Both presentation profiles are present and preserve epistemic/source inspection.
- Computational model scenes are explicitly distinguishable from physical observations.
- Domain payloads remain separate from shared rendering primitives.
- Documentation for Veyra, Chronovisor, and the Garden points to this contract.
- Schema tests run in the existing Python CI test suite.
