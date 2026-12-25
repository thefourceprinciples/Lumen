# Research Charter — The Physical Foundations of Imagination

**Investigation ID:** PFI-001  
**Checkpoint lineage:** 0.1  
**Status:** Active; transferred into Lumen's research record on 2026-12-24.  
**Experiment 009:** Specified in Veyra World Specification 0.3; not executed.

## 1. Foundational question

How can a physical system generate, manipulate, and evaluate representations of unrealized possibilities?

The central objective is to identify and experimentally characterize physical or computational mechanisms by which systems generate, evaluate, and revise representations of possibilities that have not yet been realized.

This investigation does not require consciousness as a premise. It does not assume that a successful generative mechanism is equivalent to human imagination, subjective experience, or general intelligence.

## 2. Method commitments

- Physical and computational grounding: specify mechanisms and observable operations.
- Falsifiability: state predictions and outcomes that could weaken or reject a hypothesis.
- Evidence before interpretation: distinguish measured output from explanation.
- Reproducibility: preserve designs, parameters, seeds, code versions, and execution records.
- Conceptual independence: do not define imagination by assuming the answer to the research question.
- Negative-result preservation: retain failed, null, and inconclusive outcomes.
- Scope control: new hypotheses must connect to the objective, specify a mechanism, falsifiable prediction, observable outcome, competing explanation, and bounded method.

## 3. Hypothesis register

### Primary generative mechanisms

| ID | Hypothesis | Current status |
|---|---|---|
| H1 | Systems can generate representations of possibilities not directly encountered. | Open |
| H2 | Compositional generativity allows systems to construct novel configurations from acquired constituents while preserving governing relations. | Open; immediate priority |
| H3 | Systems can represent and use causal relations to evaluate unrealized configurations. | Open |
| H4 | Systems can track the sources of representational elements and distinguish recombination from direct retrieval. | Open |
| H5 | Environmental diversity influences the range and structure of a system's generative space. | Open |

### Constraint dynamics

| ID | Hypothesis | Current status |
|---|---|---|
| H6 | Constraints can become internalized and persist after the original external constraint is removed. | Mechanism-dependent support in tested models |
| H7 | Local competence can conceal global restriction of a system's generative space. | Partially supported in tested models |
| H8 | Exploration costs can produce persistent restrictions in later behavior. | Supported in tested model |
| H9 | Historical exploration costs and penalties can shape later generative distributions. | Supported in tested model |
| H10 | Architectural structure influences generalization behavior. | Supported in tested models |

These findings are model-specific. They are not established universal properties of physical or biological systems.

### Prospective questions

| ID | Hypothesis | Current status |
|---|---|---|
| H11 | Generative capacity and accessibility of that capacity can diverge. | Open |
| H12 | Systems may selectively revise internalized boundaries. | Open |
| H13 | Architectural mediation generalizes beyond the tested models. | Open |
| H14 | Systems can modify constraints endogenously. | Open |
| H15 | Source-aware systems can revise constraints differently from source-unaware systems. | Open |

## 4. Historical evidence and experiments

Checkpoint 0.1 consolidates Sweeps 001–008 and experiments 008-A through 008-E. The historical record reports the following model-specific observations:

- Explicit learned restrictions can persist after training conditions change.
- Restricted access alone does not necessarily produce persistent restriction.
- Historical exploration costs or penalties can alter later behavior and generative distributions.
- Shared representations can propagate constraints.
- Different architectures can generalize differently.

Experiments 001 is quarantined. Experiments 008-A through 008-E are recorded as reported historical results, not independently verified by this transfer. Numeric claims and artifacts require correspondence checks against their original records before being treated as reproducible evidence.

The investigation has **not** established that these mechanisms constitute imagination, that suppressed generation implies lost capacity, that the results explain human imagination, that they generalize across substrates, or that subjective experience is required.

## 5. Veyra and Experiment 009

The formal target is **Veyra World Specification 0.3 — Experiment 009**. It asks whether a system can learn rules governing a synthetic world and construct novel, valid, functional organisms from known primitives.

The experimenter supplies environmental laws, component semantics, graph grammar, hard physical constraints, and resource accounting. The system is expected to learn useful arrangements from examples and feedback. Evaluation tasks and target configurations are withheld.

### World and ontology

- A hybrid coastal ecosystem represented as a 3×3 orthogonally connected grid.
- Each cell has light, water, temperature, and dissolved nutrient variables (0–100).
- Four environmental phases: illumination, warming, inundation, drainage.
- Five component types: Anchor, Photosynthetic membrane, Storage chamber, Transport filament, Filtering structure.
- Organisms are typed, attributed graphs with attachment, structural-connection, and resource-transport relations.
- Validity is separate from efficiency and includes connectivity/support, acquisition, compatible resource paths, transport limits, placement constraints, resource accounting, and physical tolerances.

### Learning and evaluation design

Training includes primitive demonstrations, seed organisms (Sunweft, Siltbell, Threadroot), valid variations without the held-out target motif, and invalid examples with explanations.

Evaluation must withhold:
- The exact target graph and graph-isomorphic copies.
- Exact cross-environment placement and resource-routing solutions.
- Evaluation task descriptions and answer keys.

Leakage controls include graph topology/isomorphism checks, topology-family splits, frozen train/dev/test sets and scoring, and use of development data—not final test data—for tuning.

Evaluation tasks cover:
1. Light acquisition above water with storage below, while anchored under periodic movement.
2. Nutrient filtering in a flowing submerged cell with storage in a low-flow location.
3. Two structurally different viable organisms solving the same resource problem.

Metrics: structural novelty relative to training, rule validity, functional success, solution diversity, resource efficiency, and robustness. Comparisons: random valid search, memorization/minimal edit, unstructured recombination, and a compositional model under matched candidate-generation, search, and compute budgets.

Primary success criterion: the compositional model produces more functionally successful, structurally novel organisms than memorization and unstructured-recombination baselines under matched budgets. Positive results support compositional generalization only in this synthetic task—not consciousness, human-like imagination, or general intelligence.

### Freeze requirements before execution

Environmental coefficients; component properties and thresholds; graph grammar and validator; concrete train/dev/test graphs; held-out topology families; task prompts; metrics; random seeds and trial count; candidate and compute budgets; and reproducibility manifest.

### Implementation boundary

Veyra 0.3 is the experimental specification. The repository's later Veyra 1.1 engine is a simplified deterministic prototype with material differences, including a coarse environment, a reduced graph grammar, greedy routing, and no mortality, nutrient consumption, mechanical disturbance simulation, or environmental feedback. It does not implement the full training/evaluation protocol, held-out splits, baselines, or preregistration. Do not treat its demonstrations or novelty metric as Experiment 009 results.

## 6. Scope and phase authorization

The investigation is organized into four branches:

- **A — Generative mechanisms:** current priority; compositional generativity first.
- **B — Causal simulation:** deferred Phase 2.
- **C — Constraint dynamics:** preserve as a related research branch and historical evidence base.
- **D — Epistemic monitoring:** deferred Phase 5.

Checkpoint 0.1 authorized a bounded Phase 1 investigation of whether a physical computational system can generate structurally coherent configurations it has never directly encountered using acquired constituents. Success requires learning constituents, withholding valid combinations, generating withheld combinations while preserving structural relations, outperforming baselines, reproducing results, and testing alternative explanations. Stop after evaluation; no automatic Phase 2.

Excluded without explicit approval: universal theories of consciousness or intelligence, comprehensive biology/evolution, political or institutional reform, unsupported ethical claims, and unrelated Fource-A extensions.

## 7. Mathematical candidate framework

The expressions

`x = T_K(x) f(x, θ)` and `K = K(θ, E, t)`

are speculative candidate frameworks associated with the broader Fource-A boundary discussion. They are not established physical theory. No untested claims about convexity, geometry, hard-boundary equivalence, dynamic-boundary extensions, or biological relevance may be presented as findings.

## 8. Decisions and governance

Checkpoint 0.1 records decisions D01–D10: retain the foundational question and historical sweeps; quarantine unverified numeric claims; preserve constraint dynamics as Branch C; defer consciousness claims; prioritize H2; prohibit unapproved scope expansion; preregister experiments; preserve negative/inconclusive outcomes; and separate empirical findings from philosophical interpretation.

The Research Steward operating model governs Lumen's execution. The Garden Curator owns scope and orchestration; Pedagogue-Mentor performs metacognitive review; specialist archetypes contribute bounded work products. Lumen may not silently change the research charter, grant itself permissions, or merge repository changes.

## 9. Immediate next action

Conduct a requirements-level audit of the current Veyra 1.1 code against Veyra 0.3. Produce a traceable gap matrix and a minimal implementation plan. Do not execute Experiment 009 until the full specification, numeric parameters, dataset splits, baselines, trial count, budgets, and preregistration are complete and reviewed.

## 10. Transfer integrity

This charter reconstructs the investigation state from the consolidated Checkpoint 0.1 and Veyra World Specification 0.3 records available in the working research context. It is a continuity artifact, not an independent verification of historical experiments. Original source artifacts and exact raw outputs should be linked or hashed when recovered.
