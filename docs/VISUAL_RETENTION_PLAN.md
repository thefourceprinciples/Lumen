# Phase 4d — Retention plan (proposal)

No storage is enabled by this plan. The steward must approve a deployment
specific policy before any implementation is activated.

## Required deployment decisions

- Select an absolute private local directory outside the repository and web root.
- Define authenticated human steward identity and owner-only access enforcement
  for the actual operating system; reject writes when enforcement is unavailable.
- Choose a finite maximum retention period and expiry enforcement schedule.
- Define how per-record consent binds record digests, location and expiry.
- Define deletion of primary and derived records, including dependent references.
- Decide whether backups and independent checkpoints are permitted; default off.
- Define crash recovery, clock rollback handling and restore verification.

## Proposed lifecycle

1. Preview the exact records and destination without writing.
2. Obtain explicit steward consent for the displayed record digests and expiry.
3. Revalidate records and consent immediately before an atomic local write.
4. Permit inspection and deletion by the authenticated steward.
5. Enforce expiry on access and through a scheduled cleanup mechanism.
6. Revalidate on recovery; never expose expired or inconsistent content.

Consent is not a model output. A consent flag or bearer token alone does not
establish human identity. Do not log raw images, interpretations or credentials.
Deletion does not guarantee forensic erasure; disclose backup and filesystem
limitations before consent. No automatic cloud sync or claim promotion.

## Acceptance criteria

Test refusal without consent, wrong record or destination, expired consent,
unauthorized access, corrupt records, interrupted writes, expiry, deletion and
restore. Establish independent checkpoint and backup policies before enabling
either. Steward approval of this document is not a substitute for the actual
per-record consent or deployment configuration.
