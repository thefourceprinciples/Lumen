export function computeCoverageTelemetry({ totalZones = 10, activeHsmZones = 8, blindSpotLabels = [] }) {
  const safeTotal = Math.max(1, Number(totalZones));
  const covered = Math.max(0, Math.min(safeTotal, Number(activeHsmZones)));
  const unobservedPct = Number((((safeTotal - covered) / safeTotal) * 100).toFixed(2));
  const closureBlocked = unobservedPct > 25;

  return Object.freeze({
    total_zones: safeTotal,
    active_hsm_zones: covered,
    unobserved_pct: unobservedPct,
    blind_spots: [...blindSpotLabels],
    premature_closure_blocked: closureBlocked,
    epistemic_status: closureBlocked
      ? `INCOMPLETE_COVERAGE (${unobservedPct}% dark — cannot certify clean bill)`
      : `SUFFICIENT_COVERAGE (${unobservedPct}% dark)`
  });
}
