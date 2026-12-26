# LKI-INV-001 — WP-002.7 Evidence-Coverage Audit

**Investigation:** LKI-INV-001 — Conditions for Cooperative Integrity in Living Systems  
**Work package:** WP-002.7  
**Status:** PRELIMINARY INTERNAL COVERAGE AUDIT — NOT A SYSTEMATIC REVIEW  
**Audit basis:** Seven existing WP-002 documents on the repository main branch at commit `1348a2402f5017ded01ecd806752999427fe173f`.  
**Purpose:** Determine whether the current evidence base is adequate to begin provisional operational definitions in WP-003, and identify limitations that must remain visible.

## 1. Executive assessment

The current evidence base is adequate to begin **provisional, context-bounded operational definitions** for intestinal epithelial/tissue maintenance and recovery. It is not adequate to claim a general theory of cooperative integrity, establish universal causal mechanisms, estimate a universal integrity score, or validate Fource-A/CUC.

The strongest coverage is in epithelial cell turnover and lineage dynamics, barrier function, extrusion/mechanical organization, and selected injury-repair mechanisms. The evidence also contains meaningful coverage of stromal/immune interactions, metabolic state, and vascular delivery.

The main weakness is not simply a missing biological topic. It is uneven evidence depth and inconsistent measurement across topics. The corpus is a targeted collection of studies, not a reproducible systematic search. It does not yet support formal evidence grading or quantitative cross-study synthesis.

**Disposition:** Proceed to WP-003 as a provisional measurement/definition specification, with explicit scope limits and a source-verification backlog. Do not delay all operationalization until the literature is exhaustive; do not mistake operational readiness for evidential completeness.

## 2. Corpus inventory

| Record | Coverage | Evidence entries | Main contribution |
|---|---|---:|---|
| WP-002 preliminary dossier | Tissue homeostasis, communication, feedback, mechanics, competition | 9 | Broad conceptual map; mostly review literature |
| WP-002.1 primary-study map | Crypt lineages, stem-cell dynamics, restitution, plasticity | 10 | Cell turnover and competing lineage explanations |
| WP-002.2 barrier sweep | Coverage, junctions, permeability, electrophysiology | 7 | Separates epithelial continuity from barrier function |
| WP-002.3 mechanical/extrusion sweep | Crowding, tension, energy state, extrusion, gap closure | 5 | Mechanical and population regulation |
| WP-002.4 stromal/immune sweep | Fibroblasts, endothelium, macrophages, ILCs, matrix | 8 | Distributed niche and repair interactions |
| WP-002.5 metabolic/resource sweep | Nutrient sensing, lineage metabolism, redox, mitochondria, oxygen | 7 | Cell-specific metabolic constraints and metabolite signaling |
| WP-002.6 vascular/perfusion sweep | Perfusion, oxygen gradients, vascular niche, transport | 6 | Delivery and tissue recovery as distinct endpoints |

These are document-entry counts, not counts of unique independent experiments. Some studies or mechanisms recur across documents. The corpus has not been deduplicated at the study/cohort level.

## 3. Coverage by biological dimension

### 3.1 Stronger coverage

**Epithelial turnover and lineage dynamics**
- Clone persistence/extinction, stem-cell position, progenitor contribution, plasticity, and injury-associated restitution are represented.
- Competing explanations are preserved rather than forcing one universal stem-cell hierarchy.
- Remaining limitation: much of the mechanistic lineage evidence is mouse-based, with intestinal-region and injury-specific boundaries.

**Barrier and epithelial function**
- Multiple measurement classes appear: histology, epithelial coverage, junctional localization, tracer permeability, TEER, electrophysiology, and wound closure.
- The evidence directly supports treating structure and physiological function as separate endpoints.
- Remaining limitation: protocols and assays are not harmonized; different tracers, tissue preparations, and measurement conditions cannot be pooled naively.

**Mechanical organization and extrusion**
- The sweep includes crowding, epithelial tension, energy-associated selection, extrusion, and the possibility that extrusion itself creates barrier breaches.
- This supports distinguishing cell removal from successful gap closure and functional recovery.
- Remaining limitation: direct force measurements and comparable spatial/time-resolved mechanical datasets are limited in the selected corpus. Cell shape alone is not a force measurement.

### 3.2 Meaningful but uneven coverage

**Stromal and immune coordination**
- Fibroblast-derived signals, endothelial/lymphatic niche contributions, macrophage repair roles, efferocytosis, ILC-associated matrix remodeling, and persistent inflammatory stromal states are represented.
- This argues against an epithelium-only model of repair.
- Remaining limitation: different studies use different injury models, cell-state definitions, and endpoints. Human evidence is more limited and often observational or ex-vivo.

**Metabolic and resource constraints**
- Evidence covers lineage-specific metabolism, mitochondrial function, redox state, nutrient sensing by mesenchymal cells, and injury-associated metabolite signaling.
- It supports separating substrate availability, uptake, processing, metabolic capacity, and metabolite-mediated signaling.
- Remaining limitation: direct quantitative resource flux and competition between identified neighboring cell populations are underrepresented.

**Vascular perfusion and oxygen delivery**
- Evidence distinguishes vascular flow, oxygenation, oxygen gradients, vascular signaling, epithelial resealing, and nutrient transfer.
- Human-derived engineered systems provide useful mechanistic platforms, but they are not equivalent to intact organs.
- Remaining limitation: concurrent longitudinal measurement of perfusion, local oxygen, cellular metabolism, barrier function, and tissue performance is scarce in the selected evidence.

### 3.3 Weak or missing coverage

1. **Innervation and neuro-epithelial regulation:** enteric neural circuits, glial contributions, sensory feedback, and neuroimmune interactions are not systematically covered.
2. **Endocrine and systemic regulation:** hormones, systemic stress responses, circulating factors, and organ-level feedback are only indirectly represented.
3. **Microbiome and host-microbial interactions:** microbial metabolites, colonization resistance, ecological competition, and microbiome recovery are not covered in a dedicated sweep.
4. **Adaptive immunity:** T- and B-cell contributions, antigen-specific responses, and longer-term immune memory are not systematically mapped.
5. **Lymphatic drainage and waste clearance:** lymphatic niche signaling appears, but fluid balance, interstitial clearance, and immune-cell trafficking are not comprehensively covered.
6. **Long-term outcomes:** most selected studies emphasize acute injury or short recovery windows. Durable architecture, recurrent injury, chronic inflammation, fibrosis, neoplasia, and functional reserve need better longitudinal coverage.
7. **Negative and null findings:** the corpus is not designed to capture failed replications, null effects, contradictory studies, or publication bias.
8. **Natural variation:** donor, age, sex, genotype, diet, microbiome, region, and baseline-state variability are inconsistently recorded in the current summaries.

These gaps do not all need to be filled before WP-003. They must be declared as exclusions or uncertainty boundaries, and prioritized before any broader claim.

## 4. Evidence quality and reproducibility audit

The current documents do not apply a common formal quality-assessment instrument. Therefore no global “high confidence” rating should be assigned.

### Current strengths
- Primary studies are distinguished from review articles in most entries.
- Most entries identify model, methods, reported finding, relevance, and context-specific limitations.
- The sweeps repeatedly distinguish animal, organoid, patient-derived, ex-vivo, engineered, and human observational evidence.
- Candidate observables and falsifiable questions are being recorded.
- The documents explicitly reject clinical inference, universal laws, and simulation-as-biological-proof.

### Outstanding source-control requirements
Before any study is used as a quantitative calibration target or decisive causal premise, record:
- verified title, authors, year, journal, DOI/PMID, and correction/retraction status;
- exact species, strain, sex, age, intestinal region, donor details where available;
- sample size and biological versus technical replicate counts;
- controls, randomization/blinding where reported, exclusions, and missing data;
- perturbation magnitude, duration, timing, and relevant protocol details;
- endpoint definition, assay, units, spatial resolution, sampling interval;
- effect estimate and uncertainty, not merely direction of change;
- limitations stated by authors and additional limitations identified by reviewers;
- independent replication or contradictory evidence, if found.

Some current entries have incomplete author or bibliographic metadata, and several are summaries rather than full-text extractions. Metadata verification is a required backlog item, not a reason to silently discard the studies.

### Evidence hierarchy is question-dependent
A randomized perturbation may support a causal claim about a specific pathway in a defined model, but may have poor external validity. Human observational evidence may have greater relevance to human tissue but weaker causal identification. Organoid and microphysiological systems enable controlled perturbation while omitting parts of the intact organism. No single model class is globally superior.

## 5. Cross-cutting measurement conclusions

The accumulated evidence supports a **vector of distinct observables**, not a single scalar integrity score.

At minimum, WP-003 should keep the following domains distinct:

1. **Cell/population dynamics:** division, differentiation, migration, extrusion, apoptosis, clone persistence, lineage contribution.
2. **Epithelial structure:** coverage, architecture, junctional localization, gap frequency and lifetime.
3. **Barrier and transport function:** tracer permeability, electrophysiology, TEER, defined substrate transfer.
4. **Mechanical state:** local tension/strain or validated proxy, adhesion, matrix properties, geometry, extrusion dynamics.
5. **Communication:** signal production, availability, transport, reception, response, and feedback delay.
6. **Stromal/immune state:** cell identity/state, spatial location, mediator production, efferocytosis, matrix remodeling.
7. **Metabolic/resource state:** substrate availability, uptake, flux, mitochondrial function, ATP/redox measures, metabolite signaling.
8. **Vascular state:** perfused-vessel fraction/flow, local oxygen tension, gradients, leakage, lymphatic function.
9. **Collective tissue outcomes:** specified organ/tissue function, recovery trajectory, architecture, persistence, and pathological remodeling.

Do not sum these domains. Any future aggregate requires a declared purpose, measurement model, justified weights, uncertainty propagation, validation against independent outcomes, and sensitivity analysis.

## 6. Important cross-study distinctions

The audit identifies several distinctions that WP-003 must preserve:

- Cell persistence is not identical to individual integrity: regulated differentiation, migration, or extrusion may be normal or protective.
- Cell survival is not identical to tissue integrity: a viable population may fail to maintain barrier or transport function.
- Epithelial coverage is not identical to sealing or physiological barrier recovery.
- Extrusion is not identical to successful repair: removal and gap closure are separate events.
- Signal presence is not identical to information transfer or effective coordination.
- Vascular perfusion is not identical to local oxygenation; oxygenation is not identical to cellular respiration.
- Nutrient abundance is not identical to metabolic capacity or resource flux.
- Acute regeneration is not identical to durable restoration; repair can transition into chronic remodeling or fibrosis.
- Cell competition is not automatically cooperative or beneficial; outcomes depend on tissue context and state.
- Similar outcomes across different experimental models do not establish identical underlying mechanisms.

## 7. Model families justified for comparison

The current evidence motivates comparison among conventional baseline families:

- lineage/population-balance models for cell birth, differentiation, migration, and removal;
- feedback-control models for local signaling and population regulation;
- spatial reaction-diffusion models for signal and metabolite gradients;
- resource-limited population models for substrate competition and metabolic constraints;
- mechanochemical models for force, geometry, adhesion, and matrix coupling;
- vascular transport/perfusion models for delivery and oxygen fields;
- coupled multicompartment models only when the evidence and observables justify the additional complexity.

These are candidate families, not selected winners. A staged comparison should begin with the simplest adequate baseline and add mechanisms only when they improve out-of-sample prediction or explain a discriminating observation.

Fource-A/CUC should be formalized against the same declared system boundary, data, observables, perturbations, and scoring rules. It must be allowed to fail, reduce to a baseline, or add no predictive value. No claim of superiority is supported by this coverage audit.

## 8. Recommended WP-003 boundary

Proceed with the intestinal epithelium as the initial bounded case system, not “all living systems.”

WP-003 should specify:
- system boundary and spatial scale;
- cell populations and compartments included/excluded;
- reference condition and allowable baseline variability;
- disturbance classes, magnitude, duration, and timing;
- observation and recovery windows;
- independent outcome variables and assay definitions;
- measurement uncertainty, missingness, and confounders;
- operational thresholds, where justified, and their provenance;
- explicit failure conditions and falsifiers.

Use separate provisional definitions for individual-cell integrity, collective epithelial integrity, cooperation, stability, adaptation, repair, and failure. Define them in terms of context, unit, observables, and time horizon. Do not assume that one definition transfers unchanged to another biological scale.

## 9. Required follow-up backlog

| ID | Follow-up | Priority | Can WP-003 proceed? |
|---|---|---|---|
| AUD-01 | Verify bibliographic metadata and source identity across all entries | High | Yes, with provisional labels |
| AUD-02 | Extract sample sizes, controls, effect sizes, uncertainty, and exact assay details for selected anchor studies | High | Yes, before quantitative calibration |
| AUD-03 | Build study-level deduplication and evidence-to-claim traceability | High | Yes, but needed before synthesis claims |
| AUD-04 | Search contradictory, null, and replication studies for major claims | High | Yes, preserve uncertainty |
| AUD-05 | Add dedicated microbiome/host-microbial coverage | Medium | Yes, explicitly out of initial boundary unless included |
| AUD-06 | Add innervation/neuroimmune coverage | Medium | Yes, explicitly out of initial boundary unless included |
| AUD-07 | Add adaptive immunity and lymphatic clearance coverage | Medium | Yes, explicitly out of initial boundary unless included |
| AUD-08 | Add longitudinal/chronic repair and fibrosis studies | High | Provisional definitions can proceed; durability claims remain limited |
| AUD-09 | Define a common source-quality and evidence-confidence rubric | High | Required before formal evidence grading |
| AUD-10 | Assess model-system transferability and human relevance per claim | High | Required before translational claims |

## 10. Decision and safeguards

**WP-002 disposition:** Sufficient for provisional WP-003 operationalization within the intestinal epithelial/tissue case boundary; insufficient for universal theory or formal systematic evidence synthesis.

**Authorized next work:** Draft provisional operational definitions, measurement contracts, confounder requirements, and falsifiers. Continue source verification in parallel.

**Not authorized:** Simulator changes, wet-lab work, human or animal experimentation, clinical recommendations, or automatic promotion of hypotheses into established claims.

**Promotion rule:** A source summary is not a validated claim. Each claim must remain traceable to its evidence, model context, limitations, and review status. Negative, contradictory, and null results must remain visible.

## 11. Source documents audited

- `LKI_INV_001_PRELIMINARY_EVIDENCE_DOSSIER.md`
- `LKI_INV_001_PRIMARY_STUDY_EVIDENCE_MAP.md`
- `LKI_INV_001_BARRIER_INTEGRITY_EVIDENCE_SWEEP.md`
- `LKI_INV_001_MECHANICAL_EXTRUSION_EVIDENCE_SWEEP.md`
- `LKI_INV_001_STROMAL_IMMUNE_REPAIR_EVIDENCE_SWEEP.md`
- `LKI_INV_001_METABOLIC_RESOURCE_EVIDENCE_SWEEP.md`
- `LKI_INV_001_VASCULAR_PERFUSION_EVIDENCE_SWEEP.md`
