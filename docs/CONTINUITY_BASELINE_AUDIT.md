# Continuity Baseline Audit

**Status:** Initial read-only code-path audit.  
**Purpose:** Establish what survives a browser refresh, device loss, provider outage, or service interruption before designing new persistence or synchronization.

This audit describes inspected repository code, not deployment configuration or a completed disaster-recovery test. It does not prove that no external backups or operator-managed copies exist.

## 1. Lumen browser persistence

### 1.1 Browser localStorage adapter

Source: [`storage.js`](../storage.js)

- Lumen uses browser `localStorage` through `LumenStorage` for small application settings and selected state.
- A volatile in-memory map is used as a fallback when browser storage is blocked or a write fails.
- Failed persistence emits a `lumen:storage-warning` event and records a warning; a value that fell back to memory is available only for the current session.
- This is not a remote backup or shared institutional store.

**Continuity implication:** A successful in-session operation must not be assumed to have persisted across reloads. UI status must distinguish persistent browser storage from volatile session-only fallback.

### 1.2 IndexedDB archive

Source: [`lumen_addons.js`](../lumen_addons.js)

The browser archive uses:

- Database: `LumenGardenArchiveV1`
- Object store: `capsules_and_witnesses`
- Key path: `id`

The code writes selected local state, including the almanac, active monograph, and attached-source references, to IndexedDB. A background loop attempts this local synchronization every eight seconds while the document is visible. Startup hydration reads local records back into the browser runtime.

This synchronization is browser-local IndexedDB synchronization. It is not a server-side replica, cross-device synchronization, or disaster-recovery backup.

### 1.3 Research Desk checkpoints and source records

Source: [`workspace.js`](../workspace.js)

- Investigation checkpoints and source records are stored through `LumenArchiveDB`, which uses the IndexedDB archive above.
- The Research Desk can export a `LUMEN_INVESTIGATION_BACKUP_V1` JSON file.
- The backup includes a SHA-256 digest for the checkpoint. Restore checks the digest when present and validates the source digest before restoring.
- Restored source material is quarantined and must be rechecked before it is available as model context.
- Export is manually initiated; no scheduled off-device backup or cross-device restore drill is established by this code.

**Continuity implication:** The browser archive is useful working storage, but it must not be treated as the canonical institutional archive. A manually downloaded backup is only protective if it is actually stored somewhere independent and can be restored.

### 1.4 Credentials

Source: [`secrets.js`](../secrets.js), [`index.html`](../index.html)

Browser model credentials are held in session memory rather than persisted as ordinary application state. The UI warns that scripts running on the page can access them. A refresh requires re-entry. This reduces persistence in browser storage but does not protect a credential from malicious or compromised scripts executing in the same page.

## 2. Hoshi persistence and authenticity

### 2.1 SQLite store

Source: [`hoshi/db.py`](https://github.com/thefourceprinciples/hoshi-engine/blob/main/hoshi/db.py)

The inspected Hoshi database module sets:

```python
BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "hoshi_identity.db"
```

Hoshi persists identity state, events, parsed signals, memory entries, review events, interaction logs, and Chronovisor queries in SQLite. The inspected module establishes a local database path; it does not, by itself, establish remote replication, off-site backup, or a tested restore process.

### 2.2 Capsule signatures

Sources: [`hoshi/capsule_auth.py`](https://github.com/thefourceprinciples/hoshi-engine/blob/main/hoshi/capsule_auth.py), [capsule authenticity notes](https://github.com/thefourceprinciples/hoshi-engine/blob/main/docs/capsule-authenticity.md)

- Hoshi has Ed25519 capsule signing and verification primitives.
- Verification depends on a deployment-provided `HOSHI_TRUSTED_CAPSULE_KEYS` registry.
- Missing or unknown keys fail closed.
- The documentation explicitly leaves key issuance, rotation, and revocation to external governance and says there is not yet a production key-management service or automatic signing of Hoshi exports.

A valid signature authenticates origin under the configured key. It does not establish truth, review quality, or institutional authority.

## 3. Current cross-system gap

The inspected Lumen Research Desk backup format, Lumen IndexedDB records, Hoshi SQLite records, and Hoshi signed Almanac capsules are distinct persistence/exchange mechanisms.

No end-to-end Hoshi-to-Lumen exchange of a canonical `RESEARCH_DOSSIER_V1` was demonstrated by this audit. Hoshi's capsule signature mechanism is not itself a dossier exchange contract, and a local Lumen checkpoint is not an institutional research dossier.

The first shared exchange must therefore define an explicit envelope, authenticate the producer, validate the payload and its digest, enforce replay handling, preserve provenance, and leave received research pending independent review and human adjudication.

## 4. Risks and limits

| Risk | Present observation | Required control |
|---|---|---|
| Browser/profile loss | Lumen working records are browser-local | Portable backup plus tested independent restore |
| Browser storage blocked/quota-limited | localStorage can fall back to memory; IndexedDB operations can fail | Visible persistence state and export warning |
| Device loss | No tested off-device Lumen backup established here | Independent backup location and restore drill |
| Hoshi host/database loss | SQLite path identified; backup/restore not verified here | Documented backup schedule, integrity check, restore test |
| Provider disappearance | Records are not supposed to depend on model memory, but provider replacement drill is not yet established | Disable provider and recover/continue from records |
| Trust/key lifecycle | Hoshi verifier relies on externally configured key registry | Stewarded key issuance, rotation, expiry and revocation process |
| Cross-system fragmentation | Hoshi and Lumen formats are not yet connected by the canonical dossier exchange | Kernel-owned envelope and independent conformance tests |

## 5. Next implementation sequence

Do not jump straight to cloud synchronization. First establish record ownership, data classification, access rules, threat model, retention, and recovery authority.

1. **Complete the data inventory.** Enumerate every durable record type, its current storage location, source of truth, retention expectation, export path, and owner.
2. **Choose canonical record locations.** Distinguish working cache, local archive, portable backup, and canonical institutional record. Specify which records must remain usable offline.
3. **Define portable checkpoint contracts.** Version records, include schema identifiers and provenance, and make exports self-describing. Hashes detect byte changes; they do not authenticate authorship.
4. **Implement and test restore.** Restore in a clean browser profile and a second device; verify content, digest, source quarantine, and failure behavior.
5. **Establish Hoshi backup and recovery.** Back up SQLite consistently, verify the backup, and perform a restore into a clean environment.
6. **Complete Hoshi–Lumen dossier exchange.** Use the kernel-owned `EXCHANGE_ENVELOPE_V1` and `RESEARCH_DOSSIER_V1`; authenticate origin without transferring authority.
7. **Run a total model-outage drill.** Disable all model providers, recover a checkpoint, inspect evidence, perform deterministic validation, and record which tasks require a human or replacement tool.

## 6. Acceptance criteria

Continuity is not considered operational until an authorized steward can:

- Locate the canonical copy of each important institutional record.
- Export a work item and its required sources without depending on the current browser profile.
- Restore that work item in a clean environment and verify its integrity.
- Identify missing, stale, quarantined, or unrecoverable records.
- Recover Hoshi's database from a verified backup.
- Replace or disable an AI provider without changing record ownership or evidence status.
- Receive an authenticated dossier from Hoshi without automatically trusting its claims or granting it authority.

**Current conclusion:** Lumen has useful local persistence and manual backup primitives; Hoshi has SQLite persistence and capsule-authentication primitives. The institution does not yet have demonstrated, end-to-end, cross-device continuity and recovery.
