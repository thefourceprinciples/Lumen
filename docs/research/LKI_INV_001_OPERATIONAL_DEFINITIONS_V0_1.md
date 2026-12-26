# LKI-INV-001 — WP-003 Operational Definitions and Measurement Requirements

**Investigation:** LKI-INV-001 — Conditions for Cooperative Integrity in Living Systems  
**Work package:** WP-003  
**Version:** 0.1  
**Status:** PROVISIONAL RESEARCH SPECIFICATION — SUBJECT TO SOURCE VERIFICATION AND REVIEW  
**Evidence basis:** WP-002 preliminary dossier, WP-002.1 primary-study map, WP-002.2–WP-002.6 evidence sweeps, and WP-002.7 coverage audit.  
**Scope:** Intestinal epithelial maintenance and recovery as a bounded initial case. These definitions are not asserted to be universal across organisms, tissues, or levels of biological organization.

## 1. Purpose and governing rule

WP-003 translates the evidence map into operational concepts that can guide model comparison and later experiments. A term is operational only when its system boundary, observable, measurement method, context, time scale, and uncertainty can be specified.

The governing rule is **do not collapse distinct biological outcomes into one unvalidated score**. Cell survival, cell identity, epithelial coverage, junctional organization, permeability, transport, repair, and durable organ function are related but non-interchangeable.

These definitions are provisional. They may be revised or rejected when source verification, model comparison, or contradictory evidence warrants it.

## 2. Bounded system definition

### 2.1 Initial case system

The initial case is a declared region of intestinal epithelium, observed over a specified baseline, disturbance, and recovery interval. The epithelial sheet and its local crypt/niche context are the primary focus.

Depending on the question and available evidence, a model may include or explicitly exclude:
- epithelial cell populations and differentiated lineages;
- local stromal and extracellular-matrix compartments;
- local vascular/endothelial and oxygen-delivery conditions;
- resident or recruited immune populations;
- microbial or microbiome-derived influences;
- neural and endocrine/systemic inputs.

An excluded compartment is not presumed irrelevant. Its exclusion is a model-boundary choice and a stated limitation.

### 2.2 Unit of analysis

Every study or model must declare which unit it analyzes:
1. individual cell;
2. lineage or clone;
3. local cell population;
4. crypt or local epithelial unit;
5. bounded epithelial region or sheet;
6. organ-level function.

Evidence at one level does not automatically establish a claim at another. In particular, cell-level survival cannot stand in for tissue-level integrity, and a tissue-level outcome cannot establish that every constituent cell benefited.

### 2.3 Context tuple

Every observation, comparison, and model result must be associated with a context tuple:

`C = (B, U, S, R, M, X, T, A)`

Where:
- `B`: system boundary and included compartments;
- `U`: unit of analysis;
- `S`: species, strain, donor, genotype, age, and sex where reported;
- `R`: anatomical region and baseline physiological state;
- `M`: model system (in vivo, ex vivo, organoid, monolayer, chip, computational, etc.);
- `X`: disturbance or intervention, including magnitude and duration;
- `T`: observation and recovery time window;
- `A`: assay, resolution, and measurement protocol.

Missing context fields must be marked unknown or not reported; they must not be silently inferred.

## 3. Operational definitions

### 3.1 Individual-cell integrity

**Definition:** The context-dependent capacity of a cell to maintain or appropriately transition its organization, identity-associated functions, and responsiveness under specified conditions, including participation in regulated differentiation, migration, extrusion, or death when those processes contribute to tissue function.

**Not equivalent to:** indefinite survival, immobility, persistence of one molecular marker, or maximizing the number of cells.

**Operational evidence may include:** lineage/fate, viability, cell-state markers, morphology, polarity, attachment, functional activity, stress response, and the cell's regulated contribution to a tissue process.

A cell that is extruded or undergoes apoptosis may be consistent with healthy tissue-level regulation. Whether that event is appropriate depends on context, mechanism, and the effect on the tissue. Conversely, persistence of a viable cell does not by itself establish appropriate cell function.

### 3.2 Collective epithelial integrity

**Definition:** The capacity of a bounded epithelial region to maintain or recover a declared set of tissue-level structural and functional outcomes across a specified context and time interval.

The outcome set must be stated before analysis. Candidate dimensions include:
- epithelial continuity and coverage;
- junctional organization and localization;
- paracellular permeability and barrier function;
- transport or electrophysiological function;
- spatial architecture and cell organization;
- regulated renewal, differentiation, and removal;
- recovery trajectory and durable function.

No single dimension is presumed to represent the whole. A region may regain coverage while remaining abnormally permeable; junction-protein abundance may change without corresponding functional recovery.

### 3.3 Cooperation

**Definition:** An interaction among cells or populations that, under a declared context, causally contributes to a specified shared tissue function or coordinated outcome.

Evidence of cooperation requires more than co-occurrence or correlated activity. Where possible, it should identify the interaction, the affected function, the relevant perturbation or counterfactual comparison, and the distribution of costs and benefits.

Cooperation does not imply:
- equal benefit to every cell;
- absence of competition or conflict;
- persistence of every cell;
- conscious intent or a group-level agent;
- a universally beneficial outcome.

Cell competition, selective extrusion, resource allocation, and niche access may contribute to tissue maintenance in some contexts and pathology in others. Their classification depends on measured consequences, not labels alone.

### 3.4 Stability

**Definition:** The persistence of specified system outcomes within a declared acceptable region, or the system's bounded response to specified disturbances, over a stated time horizon.

Stability need not mean a static fixed point. It may involve turnover, oscillation, adaptation, metastability, or replacement of constituent cells while collective function remains within declared bounds.

Report separately:
- **Resistance:** magnitude of deviation during or immediately after disturbance.
- **Recovery:** trajectory and time required to regain specified outcomes.
- **Persistence:** maintenance of specified outcomes over the observation interval.
- **Robustness:** preservation of outcomes across a declared range of contexts or perturbations.
- **Variability:** distribution and temporal fluctuation of outcomes under reference conditions.

Do not call a system stable without naming the outcome, perturbation class, tolerance region, and observation horizon.

### 3.5 Adaptation

**Definition:** A measurable change in cell state, population composition, or tissue organization that alters the system's response to its environment or to subsequent disturbances.

Distinguish:
- **Plasticity:** change in state or behavior without requiring a heritable change;
- **Acclimation:** adjustment within an individual's lifetime or experimental interval;
- **Selection:** change in population composition associated with differential survival or reproduction;
- **Evolutionary adaptation:** heritable change across generations supported by appropriate evidence.

A short-term response, altered marker, or persistent cell state is not by itself evidence of evolutionary adaptation.

### 3.6 Repair and recovery

**Repair:** A temporally ordered process following a specified disturbance that restores one or more predeclared structural or functional outcomes.

**Recovery:** The measured trajectory of those outcomes relative to a declared reference state or acceptable range.

Record endpoint-specific processes separately:
- **Restitution:** restoration of epithelial coverage, often by migration of existing cells;
- **Regeneration:** replacement or rebuilding through cell proliferation, differentiation, or progenitor contribution;
- **Remodeling:** reorganization of tissue, matrix, vasculature, or cellular composition;
- **Fibrosis:** pathological or excessive matrix accumulation and remodeling, where established by the relevant evidence.

Coverage recovery is not equivalent to barrier recovery. Acute repair is not equivalent to durable restoration. A recovered endpoint does not establish recovery of unmeasured endpoints.

### 3.7 Failure

**Definition:** A predeclared breach of one or more critical outcomes, or loss of the capacity to recover them within a specified context and time horizon.

Classify failure by:
- endpoint and measurement;
- spatial extent;
- magnitude and duration;
- onset and trajectory;
- reversibility or persistence;
- evidence for impaired recovery;
- uncertainty and alternative explanations.

Thresholds must be justified from source data, validated assay limits, a declared reference distribution, or an explicitly labeled provisional design choice. Do not invent universal thresholds.

## 4. Measurement requirements

Every proposed measure must have a measurement record containing:

| Field | Requirement |
|---|---|
| Construct | Exact biological property intended to be measured |
| Operational endpoint | Observable quantity and decision rule |
| Assay | Instrument, protocol, reagent, or computational procedure |
| Unit | Physical or assay-specific unit; define normalized units |
| Spatial resolution | Cell, crypt, region, organ, or other declared scale |
| Temporal resolution | Sampling interval and total observation window |
| Reference | Baseline, comparator, and rationale |
| Uncertainty | Measurement error, biological variation, and confidence/interval method |
| Missingness | Missing observations, exclusions, censoring, and handling |
| Confounders | Known context variables that may alter interpretation |
| Provenance | Source, protocol/version, raw-data location, processing, and analyst |
| Threshold | Source and justification, or explicit statement that none is established |

### 4.1 Candidate measurement domains

These are candidate domains, not a required universal panel. Select measures according to the stated hypothesis and system boundary.

| Domain | Candidate observables | Important distinction |
|---|---|---|
| Cell and lineage dynamics | Cell counts, clone size, lineage contribution, proliferation, differentiation, apoptosis, extrusion | Cell number is not cell function |
| Epithelial structure | Coverage, gaps, polarity, crypt/villus architecture, junction localization | Structure is not automatically function |
| Barrier and transport | Tracer permeability, TEER/electrophysiology, transport assays | Assay and route determine interpretation |
| Mechanics | Local tension, deformation, cell shape, force-related signaling, matrix stiffness | Mechanical state is not inferred from morphology alone |
| Communication | Signal production, transport, reception, processing, response | Signal presence is not successful information transfer |
| Stromal and immune | Cell states, abundance, localization, mediator expression, efferocytosis | Cell abundance is not cell activity or function |
| Metabolic/resource | Substrate availability, uptake, metabolic flux, ATP/redox state, oxygen use | Resource abundance is not metabolic capacity |
| Vascular | Perfusion, oxygenation, vascular integrity, transport gradients | Perfusion, oxygen delivery, and respiration are distinct |
| Collective outcome | Barrier function, transport, tissue architecture, recovery trajectory, organ function | Acute endpoint recovery is not durable recovery |

### 4.2 No scalar integrity score at this stage

The default representation is a vector of separately reported endpoints, not a weighted scalar. A scalar composite may be considered only if:
1. the target construct is explicitly defined;
2. the measurement model is justified;
3. component relationships and dependencies are tested;
4. weights and thresholds are empirically justified;
5. sensitivity to weighting and missing data is reported;
6. the composite is validated against independent outcomes.

Until then, report the endpoint vector and any trade-offs directly.

## 5. Reference state and disturbance specification

A reference state is an observed distribution under a declared context, not an idealized universal healthy state. It must describe baseline variability and relevant sampling conditions.

Every disturbance specification must state:
- type and mechanism, if known;
- onset, duration, magnitude, and spatial distribution;
- whether it is imposed, naturally occurring, or inferred;
- relevant concurrent interventions;
- expected acute and delayed effects;
- the recovery window and sampling schedule.

A model must not compare recovery trajectories across different disturbance conditions as though they were equivalent without justification.

## 6. Confounders and transferability

At minimum, assess whether the following are reported and relevant:
- species, strain, genotype, age, sex, and donor;
- intestinal region and baseline state;
- diet, microbiome, and housing/environment where relevant;
- injury or perturbation type, magnitude, and timing;
- inflammatory, stromal, immune, vascular, and systemic conditions;
- culture media, oxygen conditions, passage, matrix, and batch for in-vitro systems;
- assay type, tracer properties, instrument settings, spatial resolution, and sampling interval;
- anesthesia, perfusion, tissue viability, and handling for ex-vivo/in-vivo measurements.

Transfer from cell line to organoid, animal, human tissue, or clinical setting must be treated as a separate evidence question. Similarity of one endpoint does not establish equivalence of the full system.

## 7. Falsification and revision conditions

The operational framework or a candidate mechanism must be revised, narrowed, or rejected if:
1. supposedly distinct constructs cannot be measured reproducibly or are empirically indistinguishable in the declared context;
2. the proposed measure does not track the construct it is intended to represent;
3. the predicted relationship fails under a well-specified perturbation or independent replication;
4. a simpler baseline model explains the observations equally well or better;
5. the result depends on undocumented tuning, post hoc endpoint selection, or excluded data;
6. the proposed mechanism does not survive relevant alternative explanations;
7. findings fail to transfer beyond the original model system where transfer was claimed;
8. missingness, confounding, or assay limitations prevent the stated inference.

A negative result is a valid outcome. Failure of Fource-A/CUC to add explanatory or predictive value over baseline models must be recorded without reinterpretation as success.

## 8. Model-comparison implications

WP-004 should compare candidate model families against the same declared:
- system boundary and context tuple;
- input data and perturbations;
- output observables and measurement error;
- training/calibration and held-out evaluation rules;
- baseline/reference models;
- complexity and parameter-count reporting;
- sensitivity and uncertainty analysis;
- failure criteria.

Candidate families include lineage/population-balance, feedback-control, spatial reaction-diffusion, resource-limited population, mechanochemical, vascular-transport, and justified coupled multicompartment models.

Fource-A/CUC is a candidate formalism to test, not the privileged reference. It must be allowed to reduce to an established model, add no predictive value, or fail.

## 9. Open decisions for WP-003.1

The following remain unresolved and require evidence-backed decisions:
1. Which epithelial region and biological model provide the first sufficiently documented reference case?
2. Which two or three outcome domains are necessary for a minimal initial model, without claiming they represent total integrity?
3. What reference variability and disturbance classes can be extracted reliably from existing primary studies?
4. Which measurements are sufficiently comparable across studies to support quantitative synthesis?
5. Which gaps (microbiome, innervation, adaptive immunity, lymphatic clearance, long-term outcomes, null/replication evidence) must be addressed before model selection?

These questions are not answered by choosing convenient variables from the existing simulator.

## 10. Work-package disposition and authorization boundary

**WP-003 disposition:** Provisional operational definitions established for review. Not a validated ontology, universal biological theory, or clinical standard.

**Authorized by the approved research mandate:** literature/evidence review, source verification, operational definitions, measurement specification, model comparison, simulator capability audit, and bounded computational research.

**Not authorized:** simulator modifications, wet-lab work, human or animal experimentation, clinical recommendations, or automatic promotion of claims. Any future activity outside the mandate requires separate human authorization and appropriate ethical, safety, and institutional review.

## 11. Immediate next step

WP-003.1 should turn the candidate measurement domains into a compact measurement dictionary and evidence-to-measure traceability table. In parallel, verify primary-study metadata and extract sample sizes, controls, assay details, effect sizes, uncertainty, and contradictory/null findings. Only after those steps should WP-004 select candidate models.
