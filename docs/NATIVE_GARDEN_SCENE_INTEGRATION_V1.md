# Native Garden Scene Integration V1

**Status:** Draft implementation for review  
**Branch:** `feature/lumen-native-garden-scene-v1`  
**Depends on:** Hoshi Garden archive foundation PR #11 and its read-only scene bridge

## 1. Purpose

Replace the nested full-page Hoshi interface in Lumen's primary workspace with a native, responsive Garden visualization. Hoshi remains the source of Garden records and relationships. Lumen owns only the presentation and navigation layer.

The renderer currently consumes the transport projection `HOSHI_GARDEN_SCENE_BRIDGE_V1`. It is not the canonical LKI scene schema, and it does not settle the proposed institutional identity/revision contract.

## 2. Data path

1. Lumen loads the Hoshi Garden page in a visually hidden source iframe.
2. Lumen sends a read-only `LKI_GARDEN_SNAPSHOT_REQUEST_V1` message.
3. Hoshi responds only to its parent window and an allowlisted origin with `HOSHI_GARDEN_SNAPSHOT_RESPONSE_V1`.
4. Hoshi reports source mode:
   - `backend_live`: records returned by the SQLite Garden API; explicit relationships are included only when the graph endpoint is available.
   - `standalone_cache`: only entries explicitly mapped from the static Almanac are exported. Ephemeral document-index projections are excluded.
5. Lumen validates the bridge envelope and builds a scene-local view model.

The bridge is read-only. No Hoshi mutation operation is exposed to Lumen through this channel.

## 3. Identity and epistemic boundaries

- A scene node key is a renderer-local key derived from the source system and source-local identifier. It is not an institutional identity.
- Hoshi `framework_id` is displayed as a Hoshi-local reference. It is not converted into an LKI `record_id`.
- No identity is derived from a digest.
- Garden lifecycle stages are organizational labels and are never rendered as confidence, truth, or approval.
- Explicit relationships are shown only when the source reports them as available.
- Missing relationship data is unknown/unavailable, not an empty or disconnected Mycelium graph.
- Unreviewed/proposed edges use a dashed visual treatment. Their presence does not establish semantic correctness.
- The renderer does not create, update, accept, or reject archive records or relationships.

## 4. Interaction

- **Canopy:** browse source records grouped by their supplied Plot shelfmark.
- **Mycelium:** display explicit source relationships when available; otherwise the view is disabled.
- **Find a Tree:** filter visible records by label, local reference, Plot, or invariant.
- **Tree Inspector:** inspect source-local identity, Plot, lifecycle label, invariant, and count of explicit relationships.
- **Open full Hoshi Garden:** retain direct access to the original Hoshi interface.

The record list remains available as an accessible alternative to the SVG visualization. Tree nodes are keyboard-focusable and selectable.

## 5. Fail-closed behavior

The renderer rejects unknown bridge contracts, unsupported source modes, and malformed record collections. Invalid or absent data produces a visible unavailable state. It does not generate placeholder records, inferred edges, canonical IDs, or guessed status values.

The browser tests use an explicitly test-only fixture to exercise the renderer. That fixture is not included in production data.

## 6. Known limitations

- This is an initial two-dimensional scene, not the final spatial/temporal Garden visualization.
- Branches and Blossoms are not yet independently addressable objects.
- Per-record history is not yet surfaced in the native inspector.
- The bridge currently transports Hoshi's existing record and relationship fields; it does not establish a canonical LKI identity mapping.
- Static mode can show the static Almanac projection, but cannot claim access to the live SQLite archive or its persistent Mycelium relationships.
- The bridge is currently restricted to the GitHub Pages origin and same-origin embedding.

## 7. Next integration gates

1. Review and merge Hoshi PR #11 only after its tests and archive semantics are accepted.
2. Reconcile the proposed LKI record identity/revision model before mapping Hoshi-local identifiers to canonical institutional identities.
3. Define and review a versioned, read-only LKI Garden scene projection schema in the LKI repository.
4. Add history transport and Tree-ring timeline views backed by append-only events.
5. Add Branch/Blossom identity and lifecycle only after their ownership and revision semantics are defined.
6. Extend browser coverage for mobile layout, source disconnection, relationship rendering, and accessibility.

The visualization must make the archive easier to navigate without becoming an authority over the archive.
