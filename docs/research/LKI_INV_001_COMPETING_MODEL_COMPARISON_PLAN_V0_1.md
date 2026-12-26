# LKI-INV-001 — WP-004.1 Competing models and discriminating predictions

**Version:** 0.1  
**Status:** PROPOSED COMPARISON PLAN — STEWARD REVIEW REQUIRED  
**Scope:** Intestinal epithelial integrity and recovery. No implementation or biological experiment authorized.

## 1. Objective

Compare explanations of how local epithelial integrity is maintained or restored. Ask what each model predicts beyond the observations used to construct it. The causal audit (WP-003.7) identifies limitations; it does not establish a universal mechanism.

## 2. Candidate families

| Family | Explanation | Distinguishing prediction | Failure condition |
|---|---|---|---|
| Local feedback | Local cell interactions and feedback restore function. | Some recovery persists with systemic inputs held fixed. | Local inputs cannot explain observed variation under matched conditions. |
| Resource-limited population | Resource availability constrains survival, growth and repair. | Changing resource availability changes recovery despite similar initial coverage. | Resource variation fails to account for the specified outcome. |
| Spatial reaction-diffusion | Spatial signaling and transport organize repair. | Spatial patterns or gradients predict location and timing of recovery. | Spatial information adds no predictive value over a nonspatial baseline. |
| Niche-coupled model | Stromal, immune and microbial mediators alter epithelial behavior. | Similar epithelial states diverge when niche state differs. | Niche variables add no predictive value in the tested context. |
| Systemic forcing | Organism-level conditions modify local dynamics. | Matched local states respond differently across systemic contexts. | Systemic inputs add no predictive value after local mediators are accounted for. |
| Time-varying feedback | Timing and history alter the response to disturbance. | Matched disturbances at different phases or histories yield different trajectories. | Timing effects disappear after confounders are controlled. |
| Multi-timescale model | Fast compensation and slow remodeling jointly shape recovery. | Acute recovery can precede later failure or persistent remodeling. | Slow-state variables do not improve held-out trajectory predictions. |
| Fource-A/CUC candidate | Project-specific constraints and coherence measures may add explanatory value. | A preregistered measure predicts held-out outcomes beyond matched conventional baselines. | No incremental predictive value, unstable results, or failure under plausible alternative definitions. |

These are candidate families, not mutually exclusive mechanisms. Each must specify its actual variables and assumptions before comparison. No advantage is presumed for Fource-A/CUC.

## 3. Common observation set

Use the WP-003.1 measurement dictionary. Preserve separately: cell viability and identity; epithelial coverage; junctional organization; permeability; transport; lineage dynamics; and durable recovery. Record spatial and temporal resolution, baseline, injury severity, context, uncertainty, missingness and provenance. Do not substitute a single integrity score.

The existing dossier supplies candidate observations, not a harmonized dataset. Verify source methods and comparability before selecting data. Record exclusions and avoid treating overlapping cohorts as independent.

## 4. Discriminating contrasts

1. Coverage versus sealing: can similar coverage coexist with different permeability?
2. Acute versus durable recovery: does early improvement predict later function?
3. Local versus niche context: do matched local states diverge with different niche conditions?
4. Timing and history: do phase or prior disturbance change response after accounting for confounders?
5. Compensation versus capacity: does apparent recovery persist when compensatory demands change?

These are analytical contrasts for published evidence and future approved computational work, not instructions for biological experimentation.

## 5. Fair comparison rules

Declare model boundaries, inputs, outputs, parameters and uncertainty before fitting. Use the same observations and held-out contexts for all eligible models. Separate calibration from evaluation; avoid leakage between related samples. Compare against simple persistence and ordinary feedback baselines. Record parameter burden and identifiability, not just fit. Do not interpret missing measurements as zero.

Evaluate predictive error by endpoint, uncertainty calibration, performance on held-out contexts, robustness to assumptions and failure cases. Predefine criteria before inspecting held-out results. If data cannot discriminate models, report inconclusive rather than selecting a winner.

## 6. Review and stopping conditions

Hold comparison if source provenance, outcome definitions, independent evaluation data or context matching are inadequate. Record null results and contradictory evidence. Model fit is not proof of mechanism; simulation is not physical validation. No automatic promotion of claims or authorization of simulator changes.

## 7. Next work package

WP-004.2: construct a source-linked common observation register and assess data readiness. Seek steward review before implementation. This plan is provisional and does not authorize wet-lab, human, animal or clinical work.
