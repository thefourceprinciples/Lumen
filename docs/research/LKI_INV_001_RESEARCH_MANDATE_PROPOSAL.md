# LKI Investigation 001 — Research Mandate Proposal

**Mandate ID:** `LKI-INV-001`  
**Title:** Conditions for Cooperative Integrity in Living Systems  
**Version:** 0.1.0  
**Status:** APPROVED FOR RESEARCH — HUMAN AUTHORIZATION RECORDED  
**Record class:** Research mandate proposal; not an approved protocol  
**Prepared:** 2026-12-25

## 1. Purpose

Establish a bounded, falsifiable investigation into how distinct living units preserve their integrity while participating in larger organized systems.

The broad question is:

> What physical and informational conditions allow distinct living systems to preserve their own integrity while participating in a larger, stable, cooperative system?

The initial study is deliberately narrower: **cellular and tissue organization**. Findings must not be generalized to microbial communities, organisms, or ecosystems without separate evidence and tests.

## 2. Initial research question

Under what measurable conditions can interacting cell populations maintain or recover coordinated tissue-level function after a defined disturbance, while retaining viable individual-cell regulation and preventing persistent pathological overgrowth?

This is a research question, not an assertion that cooperation, integrity, or tissue stability have one universal mechanism.

## 3. Working definitions — provisional

These definitions are operational starting points. WP-003 must refine them against established biology and measurement practice before experiments are designed.

- **Individual integrity:** preservation of a unit's bounded organization and regulated function, assessed using scale-appropriate measurable indicators. It does not mean isolation or immunity from change.
- **Cooperation:** interactions among units that contribute to a specified shared function, without assuming that all participants benefit equally.
- **Collective function:** a defined tissue-level outcome produced by interacting units.
- **Stability:** bounded persistence of specified variables or functions under stated conditions and over a stated observation interval.
- **Recovery / resilience:** the measured return toward a pre-disturbance functional range, or transition to a separately defined viable state, after a specified perturbation.
- **Adaptation:** a change that improves performance under a stated environment; it must be distinguished from short-term compensation and pathological persistence.
- **Failure:** a predeclared threshold or qualitative criterion indicating loss of individual regulation, collective function, viability, or controllability.

No single scalar “coherence” score may replace these separate measurements without validation.

## 4. Scope

### Included in the initial phase

- Literature and evidence review of cell-cell communication, tissue organization, homeostasis, repair, resource constraints, cell competition, and pathological loss of regulation.
- Comparison of established explanatory frameworks, including feedback/control models, reaction-diffusion and pattern-formation models, resource-limited population models, and relevant evolutionary or ecological models.
- Audit of the existing Bio-Lattice CUC simulator to determine what it actually represents, what it omits, and whether it can test any clearly stated hypothesis.
- Computational experiments only after definitions, baselines, and competing models are documented.

### Excluded unless separately authorized

- Human or animal experimentation, clinical intervention, diagnosis, or treatment recommendations.
- Wet-lab protocols, pathogen manipulation, or procedures intended to increase biological harm.
- Claims that a simulation establishes a biological mechanism.
- Claims that Fource-A, CUC, or any project-specific metric is a universal law of living systems.
- Automatic promotion of hypotheses into established findings.

## 5. Competing explanations

The investigation must keep multiple explanations live. At minimum:

1. **Established-mechanism account:** known signaling, adhesion, mechanical, metabolic, immune, and regulatory mechanisms adequately explain the selected observations.
2. **Distributed-control account:** tissue-level stability emerges from local feedback and interaction among cells and their environment.
3. **Resource-and-selection account:** resource availability, differential survival, and population dynamics explain a substantial part of the observed stability or failure.
4. **Hybrid account:** multiple mechanisms operate at different scales or timescales.
5. **Null / no-added-value account:** the proposed Fource/CUC framing adds no predictive or explanatory value beyond suitable established models.

These are comparison classes, not mutually exclusive universal theories.

## 6. Research objectives

- Define observable variables and operational measures for individual integrity, collective function, stability, recovery, and failure.
- Assemble a traceable evidence dossier distinguishing direct observations, established interpretations, contested explanations, and open questions.
- Identify at least two suitable baseline model families before proposing a novel model.
- Audit Bio-Lattice CUC against the selected biological question without changing the simulator to fit a preferred conclusion.
- Design reproducible, bounded computational comparisons with sensitivity analysis and explicit failure conditions.
- Identify what independent physical or laboratory evidence would be required before making biological claims.

## 7. Work packages and order

| ID | Work package | Required output |
|---|---|---|
| WP-001 | Mandate and authorization | This proposal reviewed, amended if needed, and explicitly authorized or declined by the human steward |
| WP-002 | Evidence dossier | Source-linked evidence map, disagreements, limitations, and unanswered questions |
| WP-003 | Operational definitions | Measurement table, units, observation windows, confounders, and failure criteria |
| WP-004 | Model comparison | Baseline model specifications and explicit predictions |
| WP-005 | Simulator capability audit | Traceable mapping of model variables to biological concepts, omissions, and testability |
| WP-006 | Computational experiments | Reproducible runs, controls, sensitivity results, negative results, and limitations |

WP-002 through WP-006 are authorized to proceed within the scope and safeguards of this mandate. Any expansion into excluded activities requires a separate authorization.

## 8. Evidence and provenance rules

- Every material claim must have a source, claim type, date or version, and uncertainty note.
- Distinguish primary observations from reviews, interpretations, simulations, and generated summaries.
- Record contradictory evidence and failed replications; do not silently discard them.
- A source citation or cryptographic digest supports traceability, not truth.
- Model-generated text is a proposal until independently checked.
- Simulation output is evidence about the implemented model, not direct evidence about living tissue.
- Preserve raw outputs, code/version identifiers, parameter sets, seeds where applicable, and analysis procedures.

## 9. Comparison and falsification requirements

A proposed Fource/CUC model must be compared against appropriate established baselines using the same declared observations and evaluation criteria.

The project must state in advance:
- what each model predicts;
- what observations would count against each model;
- which parameters are fitted and which are independently constrained;
- how uncertainty, sensitivity, and model complexity are handled;
- what result would show that the proposed framework adds no value.

A favorable result in one simulation is insufficient. Reproducibility, robustness, and independent review are required before any claim of added explanatory or predictive value.

## 10. Roles and authority boundaries

- **Human steward:** may authorize, amend, hold, reject, or revoke this mandate and adjudicate any promotion of claims.
- **Lumen:** coordinates work, records decisions, checkpoints, and provenance; it does not authorize itself or certify scientific truth.
- **Hoshi:** preserves sources, evidence records, competing explanations, and research history; preservation does not confer validation.
- **Bio-Lattice:** supports literature and evidence discovery; retrieved records require source-level appraisal.
- **Bio-Lattice CUC:** may host candidate computational models after the capability audit; existing code is not presumed biologically valid.
- **fource-md-kernel:** may enforce structural contracts and validation rules; structural validity is not empirical confirmation.
- **Independent reviewers:** challenge methods, assumptions, interpretations, and conclusions. Their identity and review scope must be recorded.

No agent, model, repository, signature, hash, or automated gate may grant research authority or self-certify a finding.

## 11. Safety, ethics, and public communication

This mandate authorizes no human-subject, animal, clinical, or wet-lab activity. Any such proposal requires a separate protocol, appropriate institutional review, legal and ethical authorization, and explicit human approval.

Public statements must distinguish established findings, provisional interpretations, hypotheses, simulations, and unknowns. No therapeutic, diagnostic, or safety claim may be made from this investigation without appropriate independent validation.

## 12. Completion criteria

The mandate phase is complete only when a human decision is recorded and the approved version, if any, is identifiable.

The investigation as a whole will be considered methodologically complete only when it has:
- a reviewed evidence dossier;
- operational definitions and predeclared evaluation criteria;
- suitable baseline comparisons;
- reproducible computational records, including negative results;
- a limitations and external-validation statement;
- independent review and a recorded human disposition.

A finding of “no added value,” “insufficient evidence,” or “question requires revision” is an acceptable outcome.

## 13. Human authorization record

**Decision:** APPROVED FOR RESEARCH  
**Decision-maker:** Human steward (explicit approval in ChatGPT conversation)  
**Decision date:** 2026-12-25  
**Approved version:** 0.1.0 (scope-limited; repository record pending merge)  
**Conditions or amendments:** Approval is limited to literature/evidence review, operational definition work, model comparison, simulator audit, and bounded computational research as described above. No human/animal, clinical, or wet-lab work is authorized. No changes to simulator behavior are authorized by this approval.  
**Review record:** User instruction “lets do it!” in response to the request to decide whether to approve, amend, hold, or reject the mandate. This records authorization to conduct the research, not approval of any future scientific conclusion or implementation.
