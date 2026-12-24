from core.schema import CUCVitals, ConstraintSet
from core.ledger import LumenLedger
from core.kernel import LumenKernel


def test_kernel_compose_constrain_stabilize_chain(tmp_path):
    db_file = tmp_path / "test_lumen.sqlite"
    ledger = LumenLedger(db_path=db_file)
    kernel = LumenKernel(ledger=ledger, constraints=ConstraintSet())

    # Cycle 1: Nominal execution
    r1 = kernel.step("Initialize system", CUCVitals(phase_cost=0.1))
    assert r1.directive.mode == "EXPLORE"
    assert r1.fragment.parent_id is None

    # Cycle 2: Verify parent_id links to Cycle 1's Delta Fragment
    r2 = kernel.step("Verify continuity", CUCVitals(phase_cost=0.1))
    assert r2.fragment.parent_id == r1.fragment.delta_id

    # Cycle 3: Trigger HALT circuit breaker on phase cost spike
    r3 = kernel.step("Overload test", CUCVitals(phase_cost=0.95))
    assert r3.directive.mode == "HALT"
    assert r3.fragment.return_path == "AWAIT_STEWARD"
    assert len(ledger.recent(limit=10)) == 2
    conn = ledger._connect()
    try:
        assert conn.execute("SELECT COUNT(*) FROM quarantine_fragments").fetchone()[0] == 1
    finally:
        conn.close()


def test_nonfinite_phase_cost_halts_before_cognitive_execution(tmp_path):
    calls = []
    ledger = LumenLedger(db_path=tmp_path / "nan-phase-cost.sqlite")
    kernel = LumenKernel(
        ledger=ledger,
        cognitive_fn=lambda context, directive: calls.append((context, directive)) or {
            "status": "OK",
            "summary": "must not run",
            "invariants_added": [],
            "corrections": [],
            "artifacts_modified": [],
            "return_path": "IDLE",
        },
    )

    report = kernel.step("adversarial NaN", CUCVitals(phase_cost=float("nan")))

    assert report.directive.mode == "HALT"
    assert "phase_cost" in report.directive.reason
    assert calls == []
    assert report.audit is not None and report.audit.passed is False
    assert report.output["status"] == "QUARANTINED"


def test_nonfinite_vitals_tokens_and_constraints_fail_closed(tmp_path):
    from core.schema import CUCVitals, ConstraintSet

    invalid_cases = [
        (CUCVitals(origin_integrity=float("inf")), 0.0, ConstraintSet()),
        (CUCVitals(expression_fidelity=float("nan")), 0.0, ConstraintSet()),
        (CUCVitals(phase_cost=0.1), float("nan"), ConstraintSet()),
        (CUCVitals(phase_cost=0.1), 0.0, ConstraintSet(max_phase_cost=float("inf"))),
        (CUCVitals(origin_integrity=1.01), 0.0, ConstraintSet()),
        (CUCVitals(phase_cost=-0.1), 0.0, ConstraintSet()),
    ]

    for index, (vitals, token_ratio, constraints) in enumerate(invalid_cases):
        calls = []
        ledger = LumenLedger(db_path=tmp_path / f"invalid-{index}.sqlite")
        kernel = LumenKernel(
            ledger=ledger,
            constraints=constraints,
            cognitive_fn=lambda context, directive: calls.append(True) or {
                "status": "OK",
                "summary": "must not run",
                "invariants_added": [],
                "corrections": [],
                "artifacts_modified": [],
                "return_path": "IDLE",
            },
        )
        report = kernel.step("invalid numeric input", vitals, tokens_used_ratio=token_ratio)
        assert report.directive.mode == "HALT"
        assert calls == []
        assert report.audit is not None and report.audit.passed is False


def test_regulator_direct_call_rejects_nonfinite_values():
    from core.regulator import evaluate_fource

    directive = evaluate_fource(
        CUCVitals(phase_cost=float("nan")),
        ConstraintSet(),
    )
    assert directive.mode == "HALT"
    assert "phase_cost" in directive.reason



def test_corrupt_ledger_halts_before_cognitive_execution(tmp_path, monkeypatch):
    import sqlite3

    calls = []
    db_path = tmp_path / "corrupt-before-cognition.sqlite"
    ledger = LumenLedger(db_path=db_path)
    first = ledger.append(
        __import__("core.schema", fromlist=["DeltaFragment"]).DeltaFragment(
            vitals=CUCVitals(phase_cost=0.1),
            return_path="CONTINUE",
            payload_json={"seed": True},
        )
    )
    conn = sqlite3.connect(db_path)
    try:
        conn.execute("DROP TRIGGER delta_fragments_no_update")
        conn.execute(
            "UPDATE delta_fragments SET payload_json = ? WHERE delta_id = ?",
            ('{"tampered":true}', first.delta_id),
        )
        conn.commit()
    finally:
        conn.close()

    def forbidden_cognizer(context, directive):
        calls.append(context)
        return {"status": "OK", "summary": "must not execute"}

    kernel = LumenKernel(ledger=ledger, cognitive_fn=forbidden_cognizer)
    report = kernel.step("must fail closed", CUCVitals(phase_cost=0.1))

    assert report.directive.mode == "HALT"
    assert report.output["status"] == "QUARANTINED"
    assert calls == []
    assert any("LEDGER_CHAIN_INVALID" in str(item) for item in report.audit.obstructions)
