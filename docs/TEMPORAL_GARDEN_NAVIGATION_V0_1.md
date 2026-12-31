# Temporal Garden Navigation v0.1

## Purpose

Temporal navigation lets a reader inspect the recorded history of an individual Garden Tree without mutating the archive or treating chronology as epistemic authority.

The Garden scene remains a present-day projection. The Tree Inspector requests that record's append-only Hoshi growth events and presents them oldest-to-newest. Selecting an event exposes the event metadata and scalar fields from its captured snapshot. The range control moves among recorded events.

## Data path

1. Lumen selects a Tree using its Hoshi-local `source_ref.local_id`.
2. Lumen sends `LKI_GARDEN_HISTORY_REQUEST_V1` to the embedded Hoshi source frame, with a bounded request ID and local ID.
3. Hoshi verifies the parent window and allowlisted origin, validates the local ID, and waits for its initialization sequence.
4. When the Hoshi backend is live, Hoshi reads `/api/garden/records/{framework_id}/history` and returns `HOSHI_GARDEN_HISTORY_RESPONSE_V1`.
5. Lumen accepts only the active request ID from the expected frame and origin, then renders the returned event snapshots as read-only historical observations.

## Semantics and boundaries

- Events are append-only snapshots. A `baseline_snapshot` means only that the record's visible state was captured when the ledger was initialized; earlier history remains unknown.
- Snapshot SHA-256 values identify the captured snapshot payload, not the Tree's canonical institutional identity.
- `framework_id` remains Hoshi-local. No LKI canonical record ID is generated or inferred.
- Historical fields describe what the source recorded at that moment. They do not prove that the recorded content was true, complete, approved, or more authoritative than a later snapshot.
- Selecting a historical event changes only the local inspector view. It does not roll back the source record or modify archive state.
- A standalone Hoshi cache does not contain the live SQLite history ledger. In that mode, history is explicitly unavailable rather than represented as an empty timeline.
- Missing or failed history requests remain distinct from a valid response containing zero events.

## Current scope

This increment provides per-Tree event navigation and snapshot inspection. It does not yet provide:
- a global institution-wide time slider or synchronized multi-Tree historical scene;
- historical reconstruction of all Garden records and Mycelium edges at one common instant;
- Branch/Blossom object histories;
- canonical LKI revision semantics or a ratified scene projection contract;
- time-zone normalization beyond the timestamp string returned by Hoshi.

Those capabilities require a shared, LKI-owned temporal projection contract so separate source histories are not falsely presented as one globally consistent institutional timeline.
