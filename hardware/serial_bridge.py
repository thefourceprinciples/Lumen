from __future__ import annotations

import json
from typing import Any

from core.kernel import CycleReport, LumenKernel
from core.ledger import LumenLedger
from hardware.actuator_dispatch import ActuatorCommand


class ESP32SerialBridge:
    """Translate newline-delimited sensor frames to safe ESP32 actuator commands."""

    def __init__(
        self,
        ledger: LumenLedger | None = None,
        *,
        mock: bool = False,
        port: str | None = None,
        baudrate: int = 115200,
        channel_count: int = 4,
        kernel: LumenKernel | None = None,
    ) -> None:
        if channel_count < 1:
            raise ValueError("channel_count must be at least one.")
        if kernel is not None and ledger is not None and kernel.ledger is not ledger:
            raise ValueError("Pass either a kernel or its ledger, not conflicting instances.")

        self.ledger = kernel.ledger if kernel is not None else (ledger or LumenLedger())
        self.kernel = kernel or LumenKernel(ledger=self.ledger)
        self.channel_count = channel_count
        self.mock = mock
        self.tx_frames: list[str] = []
        self.last_tx_json: str | None = None
        self.last_cycle: CycleReport | None = None
        self.last_command: ActuatorCommand | None = None

        if mock:
            self._serial: Any = None
        else:
            if not port:
                raise ValueError("port is required when mock=False.")
            try:
                import serial
            except ImportError as exc:
                raise RuntimeError("pyserial is required for a physical serial connection.") from exc
            self._serial = serial.Serial(port, baudrate=baudrate, timeout=1)

    def process_one_frame(self, frame: str | bytes | dict[str, Any] | None = None) -> str:
        """Process one sensor/drive frame and return its serialized TX JSON."""
        if frame is None:
            if self.mock:
                frame = {
                    "sensors": {"sensor_a": 0.51, "sensor_b": 0.50, "sensor_c": 0.52},
                    "drive": [0.2] * self.channel_count,
                }
            else:
                frame = self._serial.readline()

        if isinstance(frame, bytes):
            frame = frame.decode("utf-8")
        if isinstance(frame, str):
            frame = json.loads(frame)
        if not isinstance(frame, dict):
            raise ValueError("A hardware frame must be a JSON object.")

        sensors = frame.get("sensors")
        drive = frame.get("drive")
        if not isinstance(sensors, dict) or not isinstance(drive, list):
            raise ValueError("A hardware frame must contain sensor and drive objects.")

        self.last_cycle, self.last_command = self.kernel.step_hardware_cycle(
            raw_sensors=sensors,
            raw_drive=drive,
        )
        margin = (
            self.last_cycle.audit.stability_margin
            if self.last_cycle.audit is not None
            else 0.0
        )
        return self._send_command(
            self.last_command.gate_state,
            margin,
            self.last_command.dispatched_channels,
        )

    def send_halt_lockout(self) -> str:
        """Send a fail-closed actuator frame with every channel de-energized."""
        channels = (
            len(self.last_command.dispatched_channels)
            if self.last_command is not None
            else self.channel_count
        )
        return self._send_command(2, 0.0, [0.0] * channels)

    def close(self) -> None:
        if self._serial is not None:
            self._serial.close()
            self._serial = None

    def _send_command(self, gate: int, stability_margin: float, channels: list[float]) -> str:
        serialized = json.dumps(
            {"gate": gate, "k": stability_margin, "u": channels},
            separators=(",", ":"),
            allow_nan=False,
        )
        self.last_tx_json = serialized
        self.tx_frames.append(serialized)
        if self._serial is not None:
            self._serial.write((serialized + "\n").encode("utf-8"))
        return serialized
