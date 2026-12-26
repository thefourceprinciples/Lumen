# LKI-INV-001 / WP-004.4 — Independent review and holdout design

Status: PROPOSED / HOLD. Documentation only. This design is not a completed review, a preregistration, or authorization to fit models. WP-004.3 is pending in PR #65; reconcile this proposal against its final merged contents before adoption.

## Responsibilities
- Extractor: records source, cohort, endpoint, units, time origin, uncertainty, exact source location, exclusions and missingness.
- Independent reviewer: a person not responsible for the extraction or candidate model checks source-to-record fidelity and records discrepancies. A second AI pass alone does not establish independence.
- Steward: authorizes or holds progression after reviewing the audit; cannot substitute authorization for evidence. Conflicts of interest and role overlap must be disclosed.
- Lumen may organize evidence and flag discrepancies, but cannot certify its own output or grant approval.

## Extraction review
For each proposed observation, record source identifier, accessible version, figure/table/page, cohort and sample size, species, assay, units, time origin, uncertainty convention, extraction method and missing fields. Preserve original values and transformations separately. Verify cohort overlap and whether endpoints were measured on the same subjects. Mark inaccessible or ambiguous fields UNKNOWN; do not infer pairing or equivalence.

The reviewer records PASS, DISCREPANCY, or UNVERIFIABLE per field, with rationale and source location. Preserve both versions and adjudication history. Unresolved material discrepancies block confirmatory use. Reviewers must be able to reject an extraction without changing the original record.

## Evidence partitions
Development evidence may inform hypotheses and model design. Validation evidence may support prespecified model selection; once inspected it is not a fresh holdout. A holdout must be independently sourced, eligible for the same endpoint, and not used to develop or select models or scoring rules. Previously examined publications are not fresh holdouts merely because they are relabeled.

Partition by study/cohort or other dependency group, not individual rows when dependencies exist. Record shared participants, institutions, datasets, publications and access history; unresolved overlap means potentially dependent. No fixed split ratio is assumed. If no eligible holdout exists, retain exploratory status.

## Freeze before evaluation
Record candidate model definitions, conventional baselines, predictions, endpoint-specific scoring, uncertainty handling, missing-data rules, exclusions, comparison criteria and stopping rules before holdout access. Record version identifiers and a digest of the frozen specification. Use the same observations and criteria for every candidate, including Fource-A/CUC. Do not fit or score in this work package.

## Holdout access
A separate custodian should control access where feasible. Log who accessed which data and when. If the team has already seen the outcomes, disclose that fact and do not describe the data as blinded. Any post-unblinding change creates a new exploratory version; further confirmation requires new independent evidence.

## Decision gates
1. Source fidelity and cohort membership independently checked.
2. Dependency and leakage assessment documented.
3. Holdout eligibility and custodian established.
4. Model and scoring specification frozen before access.
5. Authorized steward explicitly approves the proposed evaluation.

A missing gate yields HOLD, not implied approval. Record reviewer, steward, date, evidence references, decision and rationale. Revoke or reopen a decision when material new information appears. No claim promotion follows automatically.

## Current disposition
Independent extraction review: NOT PERFORMED.
Cohort independence: UNRESOLVED.
Eligible holdout: NOT ESTABLISHED.
Frozen scoring specification: NOT ESTABLISHED.
Confirmatory comparison: HOLD.

## Next sweep
WP-004.5 — Review packet and holdout eligibility register. Prepare a source-by-source packet for a human reviewer; identify missing evidence and candidate eligibility without claiming review completion or selecting a winner.
