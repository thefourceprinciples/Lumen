import pytest

from core.ledger import LumenLedger
from core.schema import CUCVitals, DeltaFragment
from core.topos_guard import ToposGuard


def test_weiszfeld_median_resists_edge_hugging_outlier():
    guard = ToposGuard()
    points = [1.0, 1.5, 2.0, 7.42]

    median = guard.weiszfeld(points)

    assert median == pytest.approx(1.75, abs=0.05)
    assert abs(median - 7.42) > 5.0


def test_verify_rule_update_rejects_attractor_deletion():
    guard = ToposGuard()
    old_rules = {
        "OBS-RULE": {"attractor": "coherence"},
        "SAFE-RULE": {"attractor": "bounds"},
    }
    new_rules = {
        "SAFE-RULE": {"attractor": "bounds"},
    }

    audit = guard.verify_rule_update(old_rules, new_rules, rule_id="OBS-RULE")

    assert not audit.passed
    assert audit.directive_override == "HALT"
    assert any("OBS-RULE" in item and "attractor deletion" in item for item in audit.obstructions)


def test_broken_parent_chain_routes_fragment_to_quarantine(tmp_path):
    ledger = LumenLedger(db_path=tmp_path / "topos.sqlite")
    ledger.append(
        DeltaFragment(delta_id="d1", parent_id=None, vitals=CUCVitals())
    )
    ledger.append(
        DeltaFragment(delta_id="d2", parent_id="d1", vitals=CUCVitals())
    )

    # Simulate an actor bypassing the append-only trigger and altering history.
    conn = ledger._connect()
    try:
        conn.execute("DROP TRIGGER delta_fragments_no_update")
        conn.execute(
            "UPDATE delta_fragments SET parent_id = ? WHERE delta_id = ?",
            ("wrong-parent", "d2"),
        )
        conn.commit()
    finally:
        conn.close()

    assert ledger.verify_parent_chain() is False

    failed = ledger.quarantine_fragments(
        DeltaFragment(delta_id="d3", parent_id="d2", vitals=CUCVitals()),
        "Broken parent chain",
    )

    assert ledger.verify_parent_chain() is False
    conn = ledger._connect()
    try:
        quarantined = conn.execute(
            "SELECT delta_id, reason FROM quarantine_fragments"
        ).fetchone()
    finally:
        conn.close()

    assert quarantined == (failed.delta_id, "Broken parent chain")
