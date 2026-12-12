from __future__ import annotations

import hashlib
import json
import time
from dataclasses import dataclass, asdict
from typing import Dict, List, Optional, Tuple

from core.topos_guard import ObstructionRecord, ToposGuard


@dataclass(frozen=True)
class SensorPacket:
    sensor_id: str
    timestamp_s: float
    raw_adc: float
    normalized_val: float
    clipped: bool
    basin_attractor: float
    stability_margin: float
    provenance_hash: str


@dataclass
class IngestBatchReport:
    valid: bool
    consensus_val: float
    macro_attractor: float
    min_margin: float
    packets: List[SensorPacket]
    obstructions: List[ObstructionRecord]


class HardwareSensorIngest:
    """
    Promotes docs/HARDWARE_SENSORS.md into an executable ingestion gate:
    - Rejects/flags ADC rail clipping (Skorokhod boundary impact).
    - Stabilizes sensor readings onto Voronoi attractors via ToposGuard.
    - Audits multi-sensor agreement via Byzantine L1 Geometric Median.
    """

    def __init__(
        self,
        guard: Optional[ToposGuard] = None,
        adc_min: float = 0.0,
        adc_max: float = 4095.0,
        max_packet_age_s: float = 0.25,
    ) -> None:
        self.guard = guard or ToposGuard()
        self.adc_min = adc_min
        self.adc_max = adc_max
        self.max_packet_age_s = max_packet_age_s

    def read_verified_sample(
        self,
        sensor_id: str,
        raw_adc: float,
        timestamp_s: Optional[float] = None,
    ) -> SensorPacket:
        ts = timestamp_s if timestamp_s is not None else time.monotonic()
        clipped = raw_adc <= self.adc_min or raw_adc >= self.adc_max
        clamped_adc = min(self.adc_max, max(self.adc_min, raw_adc))

        span = max(1e-9, self.adc_max - self.adc_min)
        norm = (clamped_adc - self.adc_min) / span
        norm = self.guard.skorokhod.clamp_vital(norm, 0.0, 1.0, label=f"sensor_{sensor_id}")

        attractor, margin = self.guard.stabilize(norm)
        prov_payload = f"{sensor_id}:{ts:.6f}:{raw_adc:.4f}:{norm:.6f}"
        prov_hash = hashlib.sha256(prov_payload.encode("utf-8")).hexdigest()[:16]

        return SensorPacket(
            sensor_id=sensor_id,
            timestamp_s=ts,
            raw_adc=raw_adc,
            normalized_val=norm,
            clipped=clipped,
            basin_attractor=attractor,
            stability_margin=margin,
            provenance_hash=prov_hash,
        )

    def ingest_cluster(
        self,
        raw_readings: Dict[str, float],
        now_s: Optional[float] = None,
    ) -> IngestBatchReport:
        now = now_s if now_s is not None else time.monotonic()
        packets: List[SensorPacket] = []
        obstructions: List[ObstructionRecord] = []

        if not raw_readings:
            obstructions.append(ObstructionRecord(
                code="OBS-CHAIN",
                defect=1.0,
                source="sensor_ingest",
                detail="Empty sensor cluster; telemetry dropout.",
            ))
            return IngestBatchReport(False, 0.0, 0.0, 0.0, [], obstructions)

        for sid, adc_val in raw_readings.items():
            pkt = self.read_verified_sample(sid, adc_val, timestamp_s=now)
            packets.append(pkt)
            if pkt.clipped:
                obstructions.append(ObstructionRecord(
                    code="OBS-BASIN",
                    defect=1.0,
                    source=sid,
                    detail=f"ADC rail saturation on {sid} (raw={adc_val}); anti-clipping triggered.",
                ))

        # Byzantine L1 Geometric Median across active sensors
        vectors = [[p.normalized_val] for p in packets]
        consensus = self.guard.geometric_median(vectors)[0]
        macro_attractor, min_margin = self.guard.stabilize(consensus)

        for p in packets:
            if p.basin_attractor != macro_attractor:
                obstructions.append(ObstructionRecord(
                    code="OBS-BASIN",
                    defect=abs(p.basin_attractor - macro_attractor),
                    source=p.sensor_id,
                    detail=f"Sensor {p.sensor_id} ({p.normalized_val:.3f} -> {p.basin_attractor}) disagrees with {macro_attractor}",
                ))

        valid = len(obstructions) == 0
        return IngestBatchReport(
            valid=valid,
            consensus_val=consensus,
            macro_attractor=macro_attractor,
            min_margin=min_margin,
            packets=packets,
            obstructions=obstructions,
        )
