# Phase 4c — Visual evidence persistence policy proposal

Status: proposed policy, not an authorization to store evidence. This document
must be reviewed before any persistence implementation is enabled.

## Defaults and scope

Capture and interpretation remain ephemeral. No automatic disk, browser
storage, database, telemetry or log retention of images or interpretations.
Provider submission consent does not authorize local retention. A separate
per-record steward action must disclose exactly what is retained, where, for
how long, and how to delete it. No background collection or bulk opt-in.

## Proposed storage boundary

Use a dedicated local store outside the public web root and repository.
Do not sync to GitHub, cloud storage, provider APIs or the claim ledger.
Require an authenticated local steward session and owner-only filesystem
permissions; deny operation if the deployment cannot enforce these controls.
A bearer token alone is not proof of human identity. Define the actual
identity and access mechanism before enabling writes. Do not log content,
credentials, prompts or image bytes.

## Retention and deletion

Default retention is zero. Before any write, require an explicit expiry
and informed consent for the exact record and storage location. The steward
must be able to inspect and delete retained content. Deletion must cover
associated images and derived records, or explicitly disclose any remaining
references. Define and test expiry enforcement and crash recovery before
activation. Do not promise secure erasure of filesystem remnants or backups.
No indefinite retention without a separately approved policy.

## Integrity and recovery

Validate primary PNG bytes and metadata and derived record links using
core.visual_evidence before accepting records. Use atomic writes and reject
partial or inconsistent records. Hashes establish identity, not authenticity.
Record deletion and revocation are distinct from silent mutation; any audit
tombstone must have its own approved minimal retention policy. Do not retain
content in a tombstone. Independent checkpoints and backup scope, encryption,
access, expiry and deletion propagation require steward approval before
backups are enabled. A restore must revalidate records and respect deletions.

## Authority and release gate

No stored record grants authority, triggers actuators, runs a kernel cycle or
promotes a claim. Human review and claim evaluation remain separate.
Before implementation, the steward must approve the storage location,
identity/access design, retention schedule, deletion semantics, backup policy
and checkpoint procedure. Until then persistence remains disabled.
