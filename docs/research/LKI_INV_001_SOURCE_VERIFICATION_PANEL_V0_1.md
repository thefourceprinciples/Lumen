# LKI-INV-001 / WP-004.3 — Source verification and minimal comparison panel

Status: PROVISIONAL / HOLD for confirmatory comparison. Documentation only. No claim promotion, model fitting, simulator changes, or new experimental authorization. WP-004.2 was merged in PR #64; this is a source audit, not independent review.

## Scope
Acute intestinal epithelial integrity and recovery. Distinguish structural coverage, junction organization, functional permeability, injury and cell loss. Do not infer durable cooperative integrity from acute repair.

## Source audit

### S1 — Derikx et al. 2008
https://doi.org/10.1371/journal.pone.0003428
Human jejunum, 30 surgical patients; acute ischemia/reperfusion. Primary paper abstract and results accessible. Histological shedding and subsequent restoration of lining continuity; I-FABP release indicates injury, not direct permeability. Reported mean (SEM) arteriovenous I-FABP gradient: 290 (46) before ischemia, 3997 (554) after ischemia, 1143 (237) after 60 min reperfusion, pg/mL. Do not treat histological continuity as proof of functional sealing. Source: abstract and results; no individual data extracted.

### S2 — Schellekens et al. 2017
https://doi.org/10.3748/wjg.v23.i48.8452
Human jejunum; dual-sugar permeability, injury markers and junction imaging. Primary article accessible. Reported plasma lactulose/rhamnose ratio: control 0.20 ± 0.09; 30 min reperfusion 0.75 ± 0.10; 120 min 0.17 ± 0.06. Verify uncertainty convention and group-specific denominators against figure legends before numerical reuse. The 120 min comparison was not statistically different from control; this is not an equivalence test. Morphological and functional observations must not be assumed paired at individual level without cohort verification. Shared authors and institution with S1; participant overlap unresolved.

### S3 — Inoue et al. 2006
https://doi.org/10.1267/ahc.05048
Rat ileum; junction protein localization and 4 kDa tracer permeability. Primary article identified and methods inspected; quantitative figure extraction and pairing remain pending. Cross-species evidence only; tracer and junction staining are not interchangeable.

### S4 — Gookin et al. 2003
https://doi.org/10.1152/ajpgi.00532.2002
Porcine ileal mucosa ex vivo. Primary paper summary and methods inspected. Restitution persisted under a condition that prevented recovery of electrical resistance; supports testing structural and functional endpoints separately. Electrical resistance is not equivalent to all tracer permeability. Tissue selection and ex vivo context limit generalization. Quantitative figure extraction pending.

## Minimal panel
P1: S1 structural continuity and injury trajectory; qualitative morphology plus reported injury marker. 
P2: S2 functional sugar ratio trajectory; preserve control and time labels, uncertainty, cohort and assay details.
P3: S4 structural restitution versus electrical resistance discordance; qualitative adversarial check pending figure extraction.
S3 is supplementary cross-species junction/tracer evidence, not a pooled human observation.

## Comparison rules
Keep study, species, tissue, assay, units, time origin, cohort and uncertainty attached to each observation. Do not pool across species or assay types; do not construct paired observations from separate cohorts. No synthetic individual records. Missing data remain missing. Do not infer equivalence from nonsignificance. Group-level data alone do not establish independent holdout or causal mechanism.

## Readiness gates
- Verify figure/table locations, denominators, uncertainty and cohort membership for every numeric extraction.
- Resolve S1/S2 overlap or treat as potentially dependent.
- Obtain independent extraction review; document discrepancies.
- Establish a genuinely independent holdout before confirmatory comparison.
- Predefine endpoint-specific scoring and conventional baselines before fitting.
- Keep model comparison on HOLD until gates are reviewed by authorized stewards.

## Next sweep
WP-004.4: independent-review and holdout design. No independent review is claimed here. Preserve all competing explanations, including local repair and systemic or niche coupling, without privileging Fource-A/CUC.
