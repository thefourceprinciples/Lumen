from __future__ import annotations

import hashlib
import json
import os
import sqlite3
from pathlib import Path
from typing import Any, List, Optional
from core.schema import CUCVitals, DeltaFragment


class LumenLedger:
    """Append-only SQLite / Turso ledger with a verifiable SHA-256 record chain."""

    def __init__(
        self,
        db_path: str | Path = "lumen_ledger.sqlite",
        turso_url: str | None = None,
        turso_token: str | None = None,
    ) -> None:
        self.db_path = str(db_path)
        use_env_turso = str(db_path) == "lumen_ledger.sqlite"
        self.turso_url = turso_url or (os.environ.get("TURSO_DATABASE_URL") if use_env_turso else None)
        self.turso_token = turso_token or (os.environ.get("TURSO_AUTH_TOKEN") if use_env_turso else None)
        self._init_db()

    def _connect(self) -> Any:
        if self.turso_url and self.turso_token:
            import libsql_experimental as libsql
            return libsql.connect(
                self.db_path,
                sync_url=self.turso_url,
                auth_token=self.turso_token,
            )
        return sqlite3.connect(self.db_path)

    def _sync_if_cloud(self, conn: Any) -> None:
        if hasattr(conn, "sync"):
            conn.sync()

    @staticmethod
    def _record_hash(
        seq: int,
        delta_id: str,
        parent_id: str | None,
        timestamp: str,
        coherence_score: float,
        phase_cost: float,
        return_path: str,
        payload_json: str,
        parent_hash: str | None,
    ) -> str:
        """Hash every stored record field plus the previous record's hash."""
        try:
            payload = json.loads(payload_json)
            canonical = json.dumps(
                {
                    "seq": int(seq),
                    "delta_id": delta_id,
                    "parent_id": parent_id,
                    "timestamp": timestamp,
                    "coherence_score": coherence_score,
                    "phase_cost": phase_cost,
                    "return_path": return_path,
                    "payload": payload,
                    "parent_hash": parent_hash,
                },
                sort_keys=True,
                separators=(",", ":"),
                ensure_ascii=False,
                allow_nan=False,
            )
        except (TypeError, ValueError, OverflowError, json.JSONDecodeError) as exc:
            raise ValueError("Ledger record cannot be canonically hashed") from exc
        return hashlib.sha256(canonical.encode("utf-8")).hexdigest()

    @staticmethod
    def _verify_rows(rows: list[tuple[Any, ...]]) -> bool:
        previous_id: str | None = None
        previous_hash: str | None = None
        previous_seq = 0
        for row in rows:
            (
                seq, delta_id, parent_id, timestamp, coherence_score,
                phase_cost, return_path, payload_json, record_hash, parent_hash,
            ) = row
            # The chain must start at sequence 1 with an explicit null parent.
            # Every subsequent row must be contiguous and linked to its predecessor.
            if int(seq) != previous_seq + 1:
                return False
            if parent_id != previous_id or parent_hash != previous_hash:
                return False
            if not record_hash:
                return False
            try:
                expected = LumenLedger._record_hash(
                    seq, delta_id, parent_id, timestamp, coherence_score,
                    phase_cost, return_path, payload_json, parent_hash,
                )
            except ValueError:
                return False
            if expected != record_hash:
                return False
            previous_id, previous_hash = delta_id, record_hash
            previous_seq = int(seq)
        return True

    def _init_db(self) -> None:
        conn = self._connect()
        try:
            self._sync_if_cloud(conn)
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS delta_fragments (
                    seq INTEGER PRIMARY KEY AUTOINCREMENT,
                    delta_id TEXT UNIQUE NOT NULL,
                    parent_id TEXT,
                    timestamp TEXT NOT NULL,
                    coherence_score REAL NOT NULL,
                    phase_cost REAL NOT NULL,
                    return_path TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS quarantine_fragments (
                    seq INTEGER PRIMARY KEY AUTOINCREMENT,
                    delta_id TEXT UNIQUE NOT NULL,
                    parent_id TEXT,
                    timestamp TEXT NOT NULL,
                    reason TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                )
                """
            )

            columns = {
                row[1] for row in conn.execute("PRAGMA table_info(delta_fragments)").fetchall()
            }
            if "record_hash" not in columns:
                conn.execute("ALTER TABLE delta_fragments ADD COLUMN record_hash TEXT")
            if "parent_hash" not in columns:
                conn.execute("ALTER TABLE delta_fragments ADD COLUMN parent_hash TEXT")
            conn.commit()

            # One-time migration: establish a hash baseline for legacy rows.
            # This protects them from subsequent undetected modification; it
            # cannot retroactively prove that pre-migration data was authentic.
            rows = conn.execute(
                """
                SELECT seq, delta_id, parent_id, timestamp, coherence_score,
                       phase_cost, return_path, payload_json, record_hash, parent_hash
                FROM delta_fragments ORDER BY seq ASC
                """
            ).fetchall()
            previous_hash: str | None = None
            for row in rows:
                (
                    seq, delta_id, parent_id, timestamp, coherence_score,
                    phase_cost, return_path, payload_json, record_hash, parent_hash,
                ) = row
                if not record_hash:
                    parent_hash = previous_hash
                    record_hash = self._record_hash(
                        seq, delta_id, parent_id, timestamp, coherence_score,
                        phase_cost, return_path, payload_json, parent_hash,
                    )
                    conn.execute(
                        "UPDATE delta_fragments SET record_hash = ?, parent_hash = ? WHERE seq = ?",
                        (record_hash, parent_hash, seq),
                    )
                previous_hash = record_hash
            conn.commit()

            # SQLite triggers provide defense-in-depth against accidental
            # in-place mutation. Hash verification still detects tampering by
            # actors able to alter the database schema or bypass these triggers.
            conn.execute(
                """
                CREATE TRIGGER IF NOT EXISTS delta_fragments_no_update
                BEFORE UPDATE ON delta_fragments
                BEGIN
                    SELECT RAISE(ABORT, 'delta_fragments is append-only');
                END
                """
            )
            conn.execute(
                """
                CREATE TRIGGER IF NOT EXISTS delta_fragments_no_delete
                BEFORE DELETE ON delta_fragments
                BEGIN
                    SELECT RAISE(ABORT, 'delta_fragments is append-only');
                END
                """
            )
            conn.commit()
            self._sync_if_cloud(conn)
        finally:
            conn.close()

    def verify_parent_chain(self) -> bool:
        """Verify every historical record, parent link, and SHA-256 hash link."""
        conn = self._connect()
        try:
            self._sync_if_cloud(conn)
            rows = conn.execute(
                """
                SELECT seq, delta_id, parent_id, timestamp, coherence_score,
                       phase_cost, return_path, payload_json, record_hash, parent_hash
                FROM delta_fragments ORDER BY seq ASC
                """
            ).fetchall()
        finally:
            conn.close()
        return self._verify_rows(rows)

    def quarantine_fragments(self, fragment: DeltaFragment, reason: Any) -> DeltaFragment:
        """Isolate a failed audit fragment without adding it to the main chain."""
        if hasattr(reason, "obstructions"):
            obstructions = getattr(reason, "obstructions", [])
            reason_text = "; ".join(str(item) for item in obstructions) or "Failed coherence audit"
        elif isinstance(reason, (list, tuple)):
            reason_text = "; ".join(str(item) for item in reason) or "Failed coherence audit"
        else:
            reason_text = str(reason)

        payload = fragment.to_dict()
        conn = self._connect()
        try:
            self._sync_if_cloud(conn)
            conn.execute(
                """
                INSERT INTO quarantine_fragments (
                    delta_id, parent_id, timestamp, reason, payload_json
                ) VALUES (?, ?, ?, ?, ?)
                """,
                (
                    fragment.delta_id,
                    fragment.parent_id,
                    fragment.timestamp,
                    reason_text,
                    json.dumps(payload, sort_keys=True, separators=(",", ":"), allow_nan=False),
                ),
            )
            conn.commit()
            self._sync_if_cloud(conn)
        finally:
            conn.close()
        return fragment

    def quarantine(self, fragment: DeltaFragment, reason: Any) -> DeltaFragment:
        return self.quarantine_fragments(fragment, reason)

    def append(self, fragment: DeltaFragment) -> DeltaFragment:
        """Append a verified fragment, requiring a valid existing chain and parent."""
        if not self.verify_parent_chain():
            raise ValueError("LEDGER_CHAIN_INVALID: refusing to append to a corrupt ledger")

        payload = json.dumps(
            fragment.to_dict(), sort_keys=True, separators=(",", ":"),
            ensure_ascii=False, allow_nan=False,
        )
        conn = self._connect()
        try:
            self._sync_if_cloud(conn)
            latest = conn.execute(
                "SELECT delta_id, record_hash FROM delta_fragments ORDER BY seq DESC LIMIT 1"
            ).fetchone()
            if latest and fragment.parent_id != latest[0]:
                raise ValueError("LEDGER_PARENT_MISMATCH: fragment parent is not the latest ledger record")
            parent_hash = latest[1] if latest else None
            seq = conn.execute(
                "SELECT COALESCE(MAX(seq), 0) + 1 FROM delta_fragments"
            ).fetchone()[0]
            record_hash = self._record_hash(
                seq,
                fragment.delta_id,
                fragment.parent_id,
                fragment.timestamp,
                fragment.vitals.coherence_score,
                fragment.vitals.phase_cost,
                fragment.return_path,
                payload,
                parent_hash,
            )
            conn.execute(
                """
                INSERT INTO delta_fragments (
                    seq, delta_id, parent_id, timestamp, coherence_score,
                    phase_cost, return_path, payload_json, record_hash, parent_hash
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    seq, fragment.delta_id, fragment.parent_id, fragment.timestamp,
                    fragment.vitals.coherence_score, fragment.vitals.phase_cost,
                    fragment.return_path, payload, record_hash, parent_hash,
                ),
            )
            conn.commit()
            self._sync_if_cloud(conn)
        finally:
            conn.close()
        return fragment

    def latest(self) -> Optional[DeltaFragment]:
        """Retrieve the most recent Delta Fragment to anchor cycle t."""
        conn = self._connect()
        try:
            self._sync_if_cloud(conn)
            row = conn.execute(
                "SELECT payload_json FROM delta_fragments ORDER BY seq DESC LIMIT 1"
            ).fetchone()
        finally:
            conn.close()
        if not row:
            return None
        return self._deserialize(json.loads(row[0]))

    def recent(self, limit: int = 5) -> List[DeltaFragment]:
        """Fetch the last N Delta Fragments in chronological order."""
        conn = self._connect()
        try:
            self._sync_if_cloud(conn)
            rows = conn.execute(
                "SELECT payload_json FROM delta_fragments ORDER BY seq DESC LIMIT ?",
                (limit,),
            ).fetchall()
        finally:
            conn.close()
        return [self._deserialize(json.loads(r[0])) for r in reversed(rows)]

    @staticmethod
    def _deserialize(data: dict) -> DeltaFragment:
        v = data["vitals"]
        vitals = CUCVitals(
            origin_integrity=v["O"],
            expression_fidelity=v["E"],
            historical_continuity=v["H"],
            resonance_stability=v["X"],
            phase_cost=v["lambda"],
        )
        return DeltaFragment(
            delta_id=data["delta_id"],
            parent_id=data["parent_id"],
            timestamp=data["timestamp"],
            vitals=vitals,
            invariants_added=data.get("invariants_added", []),
            corrections=data.get("corrections", []),
            artifacts_modified=data.get("artifacts_modified", []),
            return_path=data.get("return_path", "IDLE"),
            payload_json=data.get("payload_json", {}),
        )
