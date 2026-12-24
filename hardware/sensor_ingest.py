from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any, Mapping

from core.topos_guard import ToposGuard


@dataclass
class SensorIngestReport:
    consensus_val: float
    obstructions: list[dict[str, Any]] = field(default_factory=list)
    normalized_sensors: dict[str, float] = field(default_factory=dict)


class HardwareSensorIngest:
    """Normalizes sensor samples and reports clipping or sensor-basin disagreement."""

    ADC_MAX = 4095.0

    def __init__(self, guard: ToposGuard, basin_sigma: float = 3.0) -> None:
        self.guard = guard
        self.basin_sigma = basin_sigma

    def ingest_cluster(
        self,
        raw_sensors: Mapping[str, float],
        noise_sigma: float = 0.05,
    ) -> SensorIngestReport:
        normalized: dict[str, float] = {}
        obstructions: list[dict[str, Any]] = []

        for source, raw_value in raw_sensors.items():
            try:
                value = float(raw_value)
            except (TypeError, ValueError):
                obstructions.append(
                    self._obstruction(
                        "OBS-SENSOR-INVALID",
                        str(source),
                        "non-numeric sample",
                        f"Rejected value {raw_value!r}.",
                    )
                )
                continue

            if not math.isfinite(value):
                obstructions.append(
                    self._obstruction(
                        "OBS-SENSOR-INVALID",
                        str(source),
                        "non-finite sample",
                        f"Rejected value {raw_value!r}.",
                    )
                )
                continue

            if str(source).lower() in {"raw_adc", "adc", "s0"}:
                if value <= 0.0 or value >= self.ADC_MAX:
                    rail = "low" if value <= 0.0 else "high"
                    obstructions.append(
                        self._obstruction(
                            "OBS-ADC-CLIP",
                            str(source),
                            f"{rail} ADC rail clipping",
                            f"Sample {value:g} reached the 12-bit ADC rail [0, {self.ADC_MAX:g}].",
                        )
                    )
                normalized[str(source)] = min(1.0, max(0.0, value / self.ADC_MAX))
            else:
                normalized[str(source)] = value

        if not normalized:
            obstructions.append(
                self._obstruction(
                    "OBS-SENSOR-EMPTY",
                    "sensor-cluster",
                    "no usable samples",
                    "No finite sensor samples were available for consensus.",
                )
            )
            return SensorIngestReport(0.0, obstructions, normalized)

        values = list(normalized.values())
        consensus = float(self.guard.weiszfeld_median(values))
        sigma = float(noise_sigma)
        if not math.isfinite(sigma):
            raise ValueError("noise_sigma must be finite.")
        threshold = max(abs(sigma) * self.basin_sigma, 1e-9)
        if len(values) >= 4:
            sorted_values = sorted(values)
            largest_gap_index = max(
                range(len(sorted_values) - 1),
                key=lambda index: sorted_values[index + 1] - sorted_values[index],
            )
            largest_gap = sorted_values[largest_gap_index + 1] - sorted_values[largest_gap_index]
            left_count = largest_gap_index + 1
            right_count = len(sorted_values) - left_count
            if largest_gap > threshold and left_count >= 2 and right_count >= 2:
                obstructions.append(
                    self._obstruction(
                        "OBS-BASIN",
                        "sensor-cluster",
                        "multi-sensor basin split",
                        f"Sensor groups separated by {largest_gap:.6g}, above noise threshold {threshold:.6g}.",
                    )
                )

        return SensorIngestReport(consensus, obstructions, normalized)

    @staticmethod
    def _obstruction(code: str, source: str, defect: str, detail: str) -> dict[str, str]:
        return {
            "code": code,
            "source": source,
            "defect": defect,
            "detail": detail,
        }
