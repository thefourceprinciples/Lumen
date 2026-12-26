# LKI-INV-001 / WP-004.5 — Review packet and holdout eligibility register

Status: PROPOSED / HOLD. Documentation only. This packet is not an independent review or a model evaluation. WP-004.3 (PR #65) remains pending; reconcile its final contents before adoption. WP-004.4 defines the review procedure.

## Review queue
All entries below are ready for reviewer assignment, not certified for quantitative use. Source identifiers and endpoint descriptions are inherited from WP-004.3; numerical values require source-to-record verification.

| ID | Source | Proposed use | Outstanding checks | Holdout status |
|---|---|---|---|---|
| S1 | Derikx 2008, doi:10.1371/journal.pone.0003428 | P1 continuity and injury | Exact locations, time-specific n, uncertainty, cohort overlap with S2 | EXCLUDED: previously examined |
| S2 | Schellekens 2017, doi:10.3748/wjg.v23.i48.8452 | P2 sugar ratio | Figure locations, uncertainty, denominators, separate histology cohort | EXCLUDED: previously examined |
| S3 | Inoue 2006, doi:10.1267/ahc.05048 | Supplementary junction/tracer | Pairing, figure extraction, species and assay comparability | EXCLUDED: previously examined |
| S4 | Gookin 2003, doi:10.1152/ajpgi.00532.2002 | P3 discordance | Exact conditions, endpoint definitions, figure extraction | EXCLUDED: previously examined |

These exclusions apply to this investigation's current model-development history. No eligible independent holdout has been established.

## Reviewer packet checklist
For each source, attach the accessible version and exact figure/table/page; record cohort, inclusion criteria, n, units, time origin, uncertainty convention, endpoint, extraction method and missingness. Preserve source values and any transformations separately. Check whether measurements are paired within subjects. Record reviewer identity, conflicts, date and field-level PASS / DISCREPANCY / UNVERIFIABLE with rationale. Retain original and corrected records. No reviewer has completed these checks in this packet.

## Independence register
S1/S2: shared authors and institution; participant overlap unresolved. Treat as potentially dependent until documented otherwise.
S3/S4: different species and assay contexts; not interchangeable with human data or automatically independent confirmation of human predictions.
All four: already examined for model design; not blinded holdouts.

## Candidate holdout intake
For each newly identified candidate, record citation, dataset/cohort identifier, endpoint compatibility, overlap with development sources, prior access history, custodian, availability, and exclusions. Mark UNKNOWN where unverified. A candidate is eligible only after independent review establishes independence, relevant measurements and access controls. Do not inspect outcomes to select a favorable holdout. No candidate currently qualifies.

## Decision record
Independent reviewer: UNASSIGNED.
Extraction verification: NOT PERFORMED.
Holdout custodian: UNASSIGNED.
Eligible holdout: NONE ESTABLISHED.
Frozen model/scoring specification: NOT ESTABLISHED.
Steward decision: NOT REQUESTED.
Confirmatory evaluation: HOLD.

## Next sweep
WP-004.6 — Holdout discovery and eligibility screening plan. Identify a bounded search strategy and candidate source metadata without treating any candidate as independent until checked. No model fitting, simulator changes, claim promotion, or new biological experiments.
