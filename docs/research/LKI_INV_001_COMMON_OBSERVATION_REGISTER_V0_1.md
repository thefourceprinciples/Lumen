# LKI-INV-001 — WP-004.2 Common Observation Register and Data Readiness Audit

**Version:** 0.1  
**Status:** PROVISIONAL — STEWARD REVIEW REQUIRED  
**Scope:** Intestinal epithelial integrity and recovery; literature-derived observations, not a harmonized dataset.  
**Parents:** WP-003.1 measurement dictionary, WP-003.2 extraction pilot, WP-003.7 causal audit, WP-004.1 comparison plan.

## 1. Purpose

Determine which observations can support comparison of competing explanations. This register indexes existing dossier records; it is not independent source verification or a systematic review. No model fitting or experimental work is authorized.

## 2. Candidate observation register

| ID | Observation | Source anchor | Status and limitation |
|---|---|---|---|
| O-01 | Acute epithelial shedding and continuity | WP-003.2 Derikx 2008 | Candidate; structural observations, short follow-up |
| O-02 | Dual-sugar permeability trajectory | WP-003.2 Schellekens 2017 | Candidate; small surgical sample; separate histology cohort |
| O-03 | Junction localization and tracer permeability | WP-003.2 Inoue 2006 | Candidate; rat ileum; assay-specific and small groups |
| O-04 | Coverage versus functional sealing | WP-003.3 Gookin 2003 | Candidate discordance; porcine preparation |
| O-05 | Repeated injury and remodeling | WP-003.4 | Partial; heterogeneous models and endpoints |
| O-06 | Microbial metabolism and host environment | WP-003.5 Byndloss 2017 | Partial; mouse context; indirect pathways |
| O-07 | Neural and systemic regulation | WP-003.6 | Partial; heterogeneous perturbations and timing |
| O-08 | Stromal and immune niche state | WP-002.4 | Partial; markers and function not interchangeable |
| O-09 | Resource and perfusion state | WP-002.5–002.6 | Partial; delivery and utilization distinct |
| O-10 | Durable recovery and repeat challenge | WP-003.4 and coverage audit | Insufficient common longitudinal data established |

These are pointers to prior records, not new independent studies. Exact source methods and values require verification before quantitative use.

## 3. Minimal record contract

Each extracted observation must include:
- source identifier and citation; cohort and biological unit;
- tissue, species, context, baseline, intervention and comparator;
- endpoint, assay, unit, time and spatial resolution;
- reported value, uncertainty type, sample size and missingness;
- source location, extraction method, reviewer and limitations;
- cohort-overlap status and eligibility for calibration or evaluation.

Unknown fields remain explicitly unknown. Do not invent individual-level data from group summaries. Preserve original units and distinguish non-significance from equivalence.

## 4. Readiness assessment

- Structural and functional endpoints can be contrasted in selected studies, but assay differences preclude automatic pooling.
- The human 2008 and 2017 surgical studies have uncertain cohort independence; do not assign them to independent training and test sets without verification.
- The 2017 study's histology and dual-sugar measurements are from separate groups; do not construct paired observations.
- Cross-species comparisons require explicit translation assumptions.
- Long-term reserve capacity, systemic context and repeated-disturbance outcomes lack a common verified evaluation set in this register.
- No validated composite integrity score or universal threshold is available.

## 5. Proposed evaluation partition

First verify study identity, cohort overlap, endpoint definitions, accessible data and uncertainty. Partition by independent cohort or study, not by individual rows from the same source. If independence cannot be established, keep related records together. Reserve evaluation observations before model selection; if insufficient data remain, hold the comparison.

## 6. Readiness gates

1. Source and numerical extraction verified by a distinct reviewer.
2. Endpoint and context compatibility documented.
3. Independent evaluation data identified or limitation explicitly accepted for exploratory work only.
4. Missingness, uncertainty and cohort overlap recorded.
5. Baseline models and endpoint-specific evaluation criteria fixed before evaluation.

Current disposition: HOLD for confirmatory model comparison; eligible for provisional source verification and planning only. No claim promotion, model winner or simulator change follows from this register.

## 7. Next work package

WP-004.3 — Source verification and extraction of the minimal comparison panel. Prioritize O-01 through O-04; verify source values, assay context, overlap and access to underlying data. Preserve contradictions and record exclusions. Seek steward review before any implementation.
