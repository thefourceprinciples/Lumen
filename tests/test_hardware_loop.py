import time
import json

import pytest
from fastapi.testclient import TestClient

from core.kernel import LumenKernel
from core.ledger import LumenLedger
from core.schema import ConstraintSet
from core.topos_guard import ToposGuard
from hardware.actuator_dispatch import HardwareActuatorDispatch
from hardware.sensor_ingest import HardwareSensorIngest
from hardware import ESP32SerialBridge
from api import server as api_server


def test_sensor_ingest_flags_adc_rail_and_basin_splits():
    guard = ToposGuard()
    ingest = HardwareSensorIngest(guard)

    adc_report = ingest.ingest_cluster({"raw_adc": 4095.0})
    assert any(item["code"] == "OBS-ADC-CLIP" for item in adc_report.obstructions)

    basin_report = ingest.ingest_cluster(
        {"north_a": 0.10, "north_b": 0.12, "south_a": 0.80, "south_b": 0.82},
        noise_sigma=0.05,
    )
    assert any(item["code"] == "OBS-BASIN" for item in basin_report.obstructions)
    assert basin_report.consensus_val == pytest.approx(0.46)


def test_actuator_projection_obeys_shared_budget_and_channel_bounds():
    dispatcher = HardwareActuatorDispatch(
        ToposGuard(),
        shared_budget=1.0,
        channel_max=0.7,
    )

    command = dispatcher.dispatch_safe_command(
        raw_drive=[1.4, 0.9, 0.6],
        kernel_directive="EXPLORE",
        stability_margin=0.10,
    )

    assert sum(command.dispatched_channels) <= command.shared_budget + 1e-9
    assert all(value <= 0.7 + 1e-9 for value in command.dispatched_channels)
    assert all(value >= 0.0 for value in command.dispatched_channels)


@pytest.mark.parametrize(
    "kwargs",
    [
        {"shared_budget": float("inf")},
        {"shared_budget": float("nan")},
        {"shared_budget": -0.1},
        {"channel_max": float("inf")},
        {"channel_max": [0.5, float("nan")]},
        {"watchdog_timeout": float("inf")},
        {"watchdog_timeout": -1.0},
    ],
)
def test_actuator_rejects_invalid_physical_configuration(kwargs):
    with pytest.raises(ValueError, match="finite nonnegative"):
        HardwareActuatorDispatch(ToposGuard(), **kwargs)


def test_dispatch_deenergizes_for_halt_and_watchdog_timeout():
    dispatcher = HardwareActuatorDispatch(
        ToposGuard(),
        shared_budget=2.0,
        watchdog_timeout=1.0,
    )

    halted = dispatcher.dispatch_safe_command(
        raw_drive=[0.6, 0.7],
        kernel_directive="HALT",
        stability_margin=0.10,
    )
    assert halted.gate_state == 2
    assert halted.dispatched_channels == [0.0, 0.0]

    timed_out = dispatcher.dispatch_safe_command(
        raw_drive=[0.6, 0.7],
        kernel_directive="EXPLORE",
        stability_margin=0.10,
        watchdog_heartbeat=time.monotonic() - 2.0,
    )
    assert timed_out.watchdog_timed_out
    assert timed_out.gate_state == 2
    assert timed_out.dispatched_channels == [0.0, 0.0]


def test_kernel_hardware_cycle_seals_sensor_obstructions_and_dispatches(tmp_path):
    ledger = LumenLedger(db_path=tmp_path / "hardware.sqlite")
    kernel = LumenKernel(ledger=ledger, constraints=ConstraintSet())

    cycle, command = kernel.step_hardware_cycle(
        raw_sensors={"left": 0.51, "right": 0.52, "center": 0.50},
        raw_drive=[0.4, 0.4],
    )
    assert cycle.audit is not None and cycle.audit.passed
    assert cycle.fragment.payload_json["sha256_seal"] == cycle.audit.sha256_seal
    assert sum(command.dispatched_channels) <= command.shared_budget + 1e-9

    clipped_cycle, safe_command = kernel.step_hardware_cycle(
        raw_sensors={"raw_adc": 4095.0},
        raw_drive=[0.9, 0.9],
    )
    assert clipped_cycle.directive.mode == "HALT"
    assert not clipped_cycle.audit.passed
    assert any(item["code"] == "OBS-ADC-CLIP" for item in clipped_cycle.audit.obstructions)
    assert safe_command.gate_state == 2
    assert safe_command.dispatched_channels == [0.0, 0.0]


def test_mock_serial_bridge_transmits_json_and_halt_zeroes_channels(tmp_path):
    ledger = LumenLedger(db_path=tmp_path / "serial-bridge.sqlite")
    bridge = ESP32SerialBridge(ledger=ledger, mock=True, channel_count=3)

    processed_tx = bridge.process_one_frame()
    processed_payload = json.loads(processed_tx)
    assert list(processed_payload) == ["gate", "k", "u"]
    assert isinstance(processed_payload["k"], (int, float))
    assert len(processed_payload["u"]) == 3

    halt_tx = bridge.send_halt_lockout()
    halt_payload = json.loads(halt_tx)
    assert list(halt_payload) == ["gate", "k", "u"]
    assert halt_payload == {"gate": 2, "k": 0.0, "u": [0.0, 0.0, 0.0]}
    assert bridge.tx_frames[-1] == halt_tx


def test_hardware_api_reports_gate_and_kramers_telemetry(tmp_path, monkeypatch):
    monkeypatch.setattr(api_server, "DB_PATH", str(tmp_path / "hardware-api.sqlite"))
    monkeypatch.setattr(api_server, "HARDWARE_STATUS", dict(api_server.HARDWARE_STATUS))
    monkeypatch.setenv("LUMEN_API_TOKEN", "runtime-test-token")
    client = TestClient(api_server.app)
    auth = {"Authorization": "Bearer runtime-test-token"}

    response = client.post(
        "/hardware/step",
        headers=auth,
        json={
            "sensors": {"left": 0.51, "right": 0.52, "center": 0.50},
            "raw_drive": [0.2, 0.2, 0.2],
            "noise_sigma": 0.05,
        },
    )
    assert response.status_code == 200
    telemetry = response.json()
    assert telemetry["gate_state"] in (0, 1, 2)
    assert "kramers_k" in telemetry
    assert "estimated_mtbf_s" in telemetry
    assert client.get("/hardware/status", headers=auth).json() == telemetry
    cors_response = client.options(
        "/hardware/step",
        headers={
            "Origin": "http://127.0.0.1:5500",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert cors_response.headers["access-control-allow-origin"] == "http://127.0.0.1:5500"
    file_origin_response = client.options(
        "/hardware/status",
        headers={
            "Origin": "null",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert file_origin_response.headers["access-control-allow-origin"] == "null"

    surge_response = client.post(
        "/hardware/step",
        headers=auth,
        json={
            "sensors": {"left": 0.51, "right": 0.52, "center": 0.50},
            "raw_drive": [1.0, 1.0, 1.0],
            "noise_sigma": 0.05,
            "fault_injection": "polytope_surge",
        },
    )
    assert surge_response.status_code == 200
    assert surge_response.json()["gate_state"] == 1
    assert surge_response.json()["gate_label"] == "THROTTLED_SLIDE"

    clipped_response = client.post(
        "/hardware/step",
        headers=auth,
        json={
            "sensors": {"s0": 4095},
            "raw_drive": [0.2, 0.2],
            "noise_sigma": 0.05,
        },
    )
    assert clipped_response.status_code == 200
    clipped_telemetry = clipped_response.json()
    assert clipped_telemetry["gate_state"] == 2
    assert clipped_telemetry["gate_label"] == "HALT_LOCKOUT"



def test_runtime_api_rejects_missing_and_invalid_tokens(monkeypatch):
    monkeypatch.setenv("LUMEN_API_TOKEN", "expected-token")
    client = TestClient(api_server.app)

    assert client.get("/ledger").status_code == 401
    assert client.get("/ledger", headers={"Authorization": "Bearer wrong"}).status_code == 401
    assert client.get("/ledger", headers={"Authorization": "Bearer expected-token"}).status_code == 200


def test_runtime_api_is_local_only_without_token(monkeypatch):
    monkeypatch.delenv("LUMEN_API_TOKEN", raising=False)
    remote_client = TestClient(api_server.app, client=("203.0.113.10", 4321))
    local_client = TestClient(api_server.app, client=("127.0.0.1", 4321))

    assert remote_client.get("/ledger").status_code == 403
    assert local_client.get("/ledger").status_code == 200
