import json
import sqlite3

import pytest

from core.ledger import LumenLedger
from core.schema import CUCVitals, DeltaFragment
from core.ufap_steward_review import review_digest


def make_fragment(delta_id, parent_id=None):
    return DeltaFragment(
        delta_id=delta_id,
        parent_id=parent_id,
        vitals=CUCVitals(phase_cost=0.1),
        invariants_added=[f"INV-{delta_id}"],
        return_path="CONTINUE",
        payload_json={"source": "ledger-integrity-test"},
    )


def test_full_history_hash_chain_verifies_and_links_records(tmp_path):
    db_path = tmp_path / "chain.sqlite"
    ledger = LumenLedger(db_path=db_path)
    first = ledger.append(make_fragment("delta-1"))
    second = ledger.append(make_fragment("delta-2", parent_id=first.delta_id))
    third = ledger.append(make_fragment("delta-3", parent_id=second.delta_id))

    assert ledger.verify_parent_chain() is True
    conn = sqlite3.connect(db_path)
    try:
        rows = conn.execute(
            "SELECT delta_id, parent_id, record_hash, parent_hash FROM delta_fragments ORDER BY seq"
        ).fetchall()
    finally:
        conn.close()
    assert len(rows) == 3
    assert rows[0][1] is None and rows[0][3] is None
    assert rows[1][1] == rows[0][0] and rows[1][3] == rows[0][2]
    assert rows[2][1] == rows[1][0] and rows[2][3] == rows[1][2]


def test_historical_tampering_is_detected_even_when_latest_record_is_unchanged(tmp_path):
    db_path = tmp_path / "tamper.sqlite"
    ledger = LumenLedger(db_path=db_path)
    first = ledger.append(make_fragment("delta-1"))
    second = ledger.append(make_fragment("delta-2", parent_id=first.delta_id))
    assert ledger.verify_parent_chain() is True

    conn = sqlite3.connect(db_path)
    try:
        conn.execute("DROP TRIGGER delta_fragments_no_update")
        row = conn.execute(
            "SELECT payload_json FROM delta_fragments WHERE delta_id = ?",
            ("delta-1",),
        ).fetchone()
        payload = json.loads(row[0])
        payload["invariants_added"] = ["TAMPERED"]
        conn.execute(
            "UPDATE delta_fragments SET payload_json = ? WHERE delta_id = ?",
            (json.dumps(payload), "delta-1"),
        )
        conn.commit()
    finally:
        conn.close()

    assert ledger.verify_parent_chain() is False


def test_main_ledger_rejects_update_and_delete(tmp_path):
    db_path = tmp_path / "immutable.sqlite"
    ledger = LumenLedger(db_path=db_path)
    ledger.append(make_fragment("delta-1"))

    conn = sqlite3.connect(db_path)
    try:
        with pytest.raises(sqlite3.IntegrityError, match="append-only"):
            conn.execute("UPDATE delta_fragments SET return_path = 'ALTERED' WHERE delta_id = 'delta-1'")
        conn.rollback()
        with pytest.raises(sqlite3.IntegrityError, match="append-only"):
            conn.execute("DELETE FROM delta_fragments WHERE delta_id = 'delta-1'")
    finally:
        conn.close()


def test_append_rejects_wrong_parent(tmp_path):
    ledger = LumenLedger(db_path=tmp_path / "parent.sqlite")
    ledger.append(make_fragment("delta-root"))
    with pytest.raises(ValueError, match="LEDGER_PARENT_MISMATCH"):
        ledger.append(make_fragment("orphan", parent_id="not-the-root"))


def test_legacy_ledger_rows_receive_migration_hashes(tmp_path):
    db_path = tmp_path / "legacy.sqlite"
    first = make_fragment("legacy-1")
    second = make_fragment("legacy-2", parent_id=first.delta_id)
    conn = sqlite3.connect(db_path)
    try:
        conn.execute(
            """
            CREATE TABLE delta_fragments (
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
        for fragment in (first, second):
            conn.execute(
                """
                INSERT INTO delta_fragments (
                    delta_id, parent_id, timestamp, coherence_score,
                    phase_cost, return_path, payload_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    fragment.delta_id,
                    fragment.parent_id,
                    fragment.timestamp,
                    fragment.vitals.coherence_score,
                    fragment.vitals.phase_cost,
                    fragment.return_path,
                    json.dumps(fragment.to_dict()),
                ),
            )
        conn.commit()
    finally:
        conn.close()

    migrated = LumenLedger(db_path=db_path)
    assert migrated.verify_parent_chain() is True
    conn = sqlite3.connect(db_path)
    try:
        hashes = conn.execute(
            "SELECT record_hash, parent_hash FROM delta_fragments ORDER BY seq"
        ).fetchall()
    finally:
        conn.close()
    assert all(row[0] for row in hashes)
    assert hashes[0][1] is None
    assert hashes[1][1] == hashes[0][0]



def test_verifier_rejects_non_null_root_parent_even_with_recomputed_hash(tmp_path):
    db_path = tmp_path / "invalid-root.sqlite"
    ledger = LumenLedger(db_path=db_path)
    ledger.append(make_fragment("root"))

    conn = sqlite3.connect(db_path)
    try:
        conn.execute("DROP TRIGGER delta_fragments_no_update")
        row = conn.execute(
            """SELECT seq, delta_id, parent_id, timestamp, coherence_score,
                      phase_cost, return_path, payload_json, parent_hash
               FROM delta_fragments WHERE seq = 1"""
        ).fetchone()
        seq, delta_id, _, timestamp, coherence, phase, return_path, payload, _ = row
        forged_parent = "forged-parent"
        forged_hash = LumenLedger._record_hash(
            seq, delta_id, forged_parent, timestamp, coherence, phase,
            return_path, payload, None,
        )
        conn.execute(
            "UPDATE delta_fragments SET parent_id = ?, record_hash = ?, parent_hash = NULL WHERE seq = 1",
            (forged_parent, forged_hash),
        )
        conn.commit()
    finally:
        conn.close()

    assert ledger.verify_parent_chain() is False


def test_verifier_rejects_sequence_gaps(tmp_path):
    db_path = tmp_path / "sequence-gap.sqlite"
    ledger = LumenLedger(db_path=db_path)
    first = ledger.append(make_fragment("first"))
    ledger.append(make_fragment("second", parent_id=first.delta_id))

    conn = sqlite3.connect(db_path)
    try:
        conn.execute("DROP TRIGGER delta_fragments_no_update")
        conn.execute("UPDATE delta_fragments SET seq = 3 WHERE delta_id = 'second'")
        conn.commit()
    finally:
        conn.close()

    assert ledger.verify_parent_chain() is False


def make_steward_review():
    assessment_sha = "a" * 64
    review = {
        "schema": "UFAP_STEWARD_REVIEW_V1",
        "kind": "UFAP_STEWARD_REVIEW",
        "review_id": "review-history-1",
        "assessment_sha256": assessment_sha,
        "evidence_refs": [
            {"reference": "experiment-009/run-1", "sha256": "b" * 64}
        ],
        "limitations": ["Independent replication pending"],
        "actor_id": "steward-1",
        "decision": "HOLD",
        "rationale": "Hold pending replication.",
        "reviewed_at": "2026-12-30T12:00:00Z",
        "policy_ref": "LKI-REVIEW-POLICY-1",
    }
    return assessment_sha, review


def test_steward_review_history_is_append_only_and_revocation_preserves_prior_record(tmp_path):
    ledger = LumenLedger(db_path=tmp_path / "steward-history.sqlite")
    assessment_sha, review = make_steward_review()
    appended = ledger.append_steward_review(
        review, assessment_sha256=assessment_sha
    )
    digest = review_digest(review, assessment_sha256=assessment_sha)
    assert appended["event_type"] == "UFAP_STEWARD_REVIEW"
    assert appended["payload"]["review_sha256"] == digest
    assert ledger.verify_steward_review_history() is True

    # Retrying the same review ID and content is idempotent.
    retry = ledger.append_steward_review(
        review, assessment_sha256=assessment_sha
    )
    assert retry["idempotent"] is True

    revocation = {
        "schema": "UFAP_STEWARD_REVOCATION_V1",
        "kind": "UFAP_STEWARD_REVOCATION",
        "revocation_id": "revocation-history-1",
        "prior_review_sha256": digest,
        "actor_id": "steward-1",
        "reason": "The cited evidence was superseded.",
        "revoked_at": "2026-12-30T13:00:00Z",
        "policy_ref": "LKI-REVIEW-POLICY-1",
    }
    revoked = ledger.append_steward_revocation(revocation)
    assert revoked["event_type"] == "UFAP_STEWARD_REVOCATION"
    assert ledger.append_steward_revocation(revocation)["idempotent"] is True
    history = ledger.steward_review_history()
    assert history["integrity_verified"] is True
    assert len(history["events"]) == 2
    assert history["events"][0]["payload"]["review_record"] == review
    assert history["reviews"][0]["standing"] == "REVOKED"
    second_revocation = dict(
        revocation,
        revocation_id="revocation-history-2",
        reason="A second revocation attempt must not supersede the first.",
    )
    with pytest.raises(ValueError, match="already been revoked"):
        ledger.append_steward_revocation(second_revocation)


def test_steward_history_rejects_unknown_review_and_duplicate_review_id(tmp_path):
    ledger = LumenLedger(db_path=tmp_path / "steward-invalid.sqlite")
    assessment_sha, review = make_steward_review()
    ledger.append_steward_review(review, assessment_sha256=assessment_sha)
    altered = dict(review, rationale="different content")
    with pytest.raises(ValueError, match="different content"):
        ledger.append_steward_review(altered, assessment_sha256=assessment_sha)
    unknown = {
        "schema": "UFAP_STEWARD_REVOCATION_V1",
        "kind": "UFAP_STEWARD_REVOCATION",
        "revocation_id": "revocation-unknown",
        "prior_review_sha256": "c" * 64,
        "actor_id": "steward-1",
        "reason": "Unknown review",
        "revoked_at": "2026-12-30T13:00:00Z",
        "policy_ref": "LKI-REVIEW-POLICY-1",
    }
    with pytest.raises(ValueError, match="not in durable history"):
        ledger.append_steward_revocation(unknown)


def test_steward_history_tampering_is_detected(tmp_path):
    db_path = tmp_path / "steward-tamper.sqlite"
    ledger = LumenLedger(db_path=db_path)
    assessment_sha, review = make_steward_review()
    ledger.append_steward_review(review, assessment_sha256=assessment_sha)
    assert ledger.verify_steward_review_history() is True

    conn = sqlite3.connect(db_path)
    try:
        conn.execute("DROP TRIGGER steward_review_events_no_update")
        conn.execute(
            "UPDATE steward_review_events SET payload_json = '{}' WHERE seq = 1"
        )
        conn.commit()
    finally:
        conn.close()
    assert ledger.verify_steward_review_history() is False
    with pytest.raises(ValueError, match="STEWARD_HISTORY_INVALID"):
        ledger.append_steward_review(
            dict(review, review_id="review-history-2"),
            assessment_sha256=assessment_sha,
        )
