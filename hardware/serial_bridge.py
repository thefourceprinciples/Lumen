from __future__ import annotations

import argparse
import json
import logging
import sys
import time
from typing import Any, Dict, Optional

try:
    import serial  # type: ignore
except ImportError:
    serial = None  # Allows --mock mode when pyserial is not installed

from core.kernel import LumenKernel
from core.ledger import LumenLedger
from core.topos_guard import ToposGuard

logger = logging.getLogger("lumen.serial_bridge")


class ESP32SerialBridge:
    """
    100 Hz USB Serial Daemon connecting `cuc_array_esp32s3.ino` to `LumenKernel`.
    Reads NDJSON sensor packets, executes `step_hardware_cycle()`, and returns
    compact `{"gate":0|1|2,"k":float,"u":[...]}` actuator commands.
    """

    def __init__(
        self,
        kernel: LumenKernel,
        port: str = "/dev/ttyACM0",
        baudrate: int = 115200,
        timeout_s: float = 0.05,
        mock: bool = False,
    ) -> None:
        self.kernel = kernel
        self.port = port
        self.baudrate = baudrate
        self.timeout_s = timeout_s
        self.mock = mock
        self._ser: Any = None
        self._mock_step: int = 0

    def connect(self) -> None:
        if self.mock:
            logger.info("Starting ESP32SerialBridge in --mock simulation mode.")
            return
        if serial is None:
            raise RuntimeError(
                "pyserial is required for hardware mode. Install via `pip install pyserial` or pass `--mock`."
            )
        self._ser = serial.Serial(
            port=self.port,
            baudrate=self.baudrate,
            timeout=self.timeout_s,
            write_timeout=self.timeout_s,
        )
        # Flush stale boot bytes from ESP32-S3 USB CDC buffer
        self._ser.reset_input_buffer()
        self._ser.reset_output_buffer()
        logger.info("Connected to ESP32-S3 on %s @ %d baud.", self.port, self.baudrate)

    def close(self) -> None:
        if self._ser is not None and getattr(self._ser, "is_open", False):
            try:
                self.send_halt_lockout()
            finally:
                self._ser.close()
                logger.info("Closed serial connection on %s.", self.port)

    def _read_latest_packet(self) -> Optional[Dict[str, Any]]:
        if self.mock:
            time.sleep(0.01)  # 100 Hz cadence
            self._mock_step += 1
            # Simulate nominal readings around ~2660 ADC (~0.65 normalized)
            base_adc = 2660 + ((self._mock_step % 7) - 3) * 12
            return {
                "ts_us": int(time.monotonic() * 1_000_000),
                "sensors": {"s0": base_adc, "s1": base_adc + 8, "s2": base_adc - 6},
                "raw_drive": [0.55, 0.55, 0.55],
                "noise_sigma": 0.018,
                "gate_state": 0,
                "clipped": False,
            }

        assert self._ser is not None
        latest_line: Optional[bytes] = None

        # Drain backlog so we always process the newest 100 Hz sample
        while self._ser.in_waiting > 0:
            line = self._ser.readline()
            if line:
                latest_line = line

        if latest_line is None:
            latest_line = self._ser.readline()

        if not latest_line:
            return None

        text = latest_line.decode("utf-8", errors="replace").strip()
        if not text.startswith("{"):
            return None
        return json.loads(text)

    def _write_command(self, gate: int, kramers_k: float, channels: list[float]) -> str:
        rounded_u = [round(float(val), 4) for val in channels]
        payload = json.dumps(
            {
                "gate": int(gate),
                "k": round(float(kramers_k), 3),
                "u": rounded_u,
            },
            separators=(",", ":"),
        ) + "\n"

        if self.mock:
            return payload.strip()

        assert self._ser is not None
        self._ser.write(payload.encode("utf-8"))
        self._ser.flush()
        return payload.strip()

    def send_halt_lockout(self) -> str:
        """Immediate FSM-02 Gate_State = 2 zero-duty lockout."""
        return self._write_command(gate=2, kramers_k=0.0, channels=[0.0, 0.0, 0.0])

    def process_one_frame(self) -> Optional[Dict[str, Any]]:
        pkt = self._read_latest_packet()
        if pkt is None:
            return None

        raw_sensors = pkt.get("sensors")
        if not isinstance(raw_sensors, dict) or not raw_sensors:
            cmd_str = self.send_halt_lockout()
            return {"status": "MALFORMED_SENSORS", "tx": cmd_str}

        raw_drive = [float(x) for x in pkt.get("raw_drive", [0.0, 0.0, 0.0])]
        noise_sigma = float(pkt.get("noise_sigma", 0.05))

        cycle_report, actuator_cmd = self.kernel.step_hardware_cycle(
            raw_sensors=raw_sensors,
            raw_drive=raw_drive,
            noise_sigma=noise_sigma,
        )

        tx_line = self._write_command(
            gate=actuator_cmd.gate_state,
            kramers_k=actuator_cmd.kramers_stiffness,
            channels=actuator_cmd.dispatched_channels,
        )

        return {
            "directive": getattr(cycle_report, "directive", "UNKNOWN"),
            "gate_state": actuator_cmd.gate_state,
            "kramers_k": actuator_cmd.kramers_stiffness,
            "dispatched": actuator_cmd.dispatched_channels,
            "mtbf_s": round(actuator_cmd.estimated_mtbf_s, 2),
            "tx": tx_line,
        }

    def run_forever(self, max_frames: Optional[int] = None) -> None:
        self.connect()
        frames = 0
        try:
            while max_frames is None or frames < max_frames:
                try:
                    result = self.process_one_frame()
                    if result is not None:
                        frames += 1
                        if self.mock or frames % 50 == 0:
                            logger.info("Frame %d | %s", frames, result)
                except (json.JSONDecodeError, KeyError, ValueError) as exc:
                    logger.warning("Corrupt telemetry frame (%s) -> triggering FSM-02 HALT.", exc)
                    self.send_halt_lockout()
        except KeyboardInterrupt:
            logger.info("KeyboardInterrupt received; locking out actuators.")
        finally:
            self.close()


def _default_hardware_cognizer(prompt: str) -> str:
    """Deterministic fast-path cognizer for 100 Hz hardware telemetry cycles."""
    return json.dumps({
        "summary": "Hardware telemetry coherence cycle",
        "prompt_excerpt": prompt[:120],
        "status": "NOMINAL",
    })


def main() -> None:
    parser = argparse.ArgumentParser(description="Lumen ESP32-S3 100 Hz Serial Bridge")
    parser.add_argument("--port", default="/dev/ttyACM0", help="USB serial device path (e.g. /dev/ttyACM0 or COM3)")
    parser.add_argument("--baud", type=int, default=115200, help="Serial baud rate")
    parser.add_argument("--db", default="lumen_ledger.sqlite", help="SQLite ledger path")
    parser.add_argument("--mock", action="store_true", help="Run synthetic 100 Hz loop without hardware")
    parser.add_argument("--frames", type=int, default=None, help="Optional frame limit before clean exit")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    guard = ToposGuard()
    ledger = LumenLedger(args.db)
    kernel = LumenKernel(ledger=ledger, cognitive_fn=_default_hardware_cognizer, guard=guard)

    bridge = ESP32SerialBridge(
        kernel=kernel,
        port=args.port,
        baudrate=args.baud,
        mock=args.mock,
    )
    bridge.run_forever(max_frames=args.frames)


if __name__ == "__main__":
    main()
