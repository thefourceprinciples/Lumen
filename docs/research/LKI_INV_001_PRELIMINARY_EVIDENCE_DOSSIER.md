# LKI Investigation 001 — Preliminary Evidence Dossier

**Investigation:** LKI-INV-001 — Conditions for Cooperative Integrity in Living Systems  
**Dossier ID:** LKI-INV-001-WP002  
**Version:** 0.1.0  
**Status:** PRELIMINARY SCOPING DOSSIER — NOT A SYSTEMATIC REVIEW  
**Mandate:** 0.1.0, approved for bounded research on 2026-12-25  
**Initial scale:** Cellular and tissue organization  
**Prepared:** 2026-12-25

## 1. Purpose and limits

This dossier begins WP-002 by mapping relevant established biological mechanisms and the questions they raise for later operationalization. It is a targeted scoping pass, not a systematic review, meta-analysis, exhaustive literature search, or independent replication.

The evidence reviewed here is primarily peer-reviewed review literature and a selected primary research example. Each source must be checked at full-text level during subsequent work. A review's synthesis is not itself a new experimental observation. No claim in this dossier establishes a universal law of cooperation or validates Fource-A/CUC.

## 2. Preliminary synthesis

The current literature argues against a single-factor account of tissue integrity. At least six interacting mechanism classes are relevant:

1. **Cell-cell and cell-environment communication:** cells transmit and receive signals through direct contact, ligand-receptor interactions, secreted factors, extracellular matrix, and other routes. The information received depends on cell state and context.
2. **Feedback and population regulation:** cell production, differentiation, migration, extrusion, and death are coordinated. Negative feedback can constrain growth and help maintain cell-type proportions.
3. **Mechanical organization:** forces, adhesion, tissue geometry, matrix properties, and cellular connectivity affect cell behavior and can transmit information across scales.
4. **Metabolic and resource state:** nutrient and energy conditions influence cell fate, proliferation, and the interpretation of mechanical or biochemical signals.
5. **Cell competition and quality control:** neighboring cells can compare relative fitness and selectively remove some cells. This can preserve tissue quality in some contexts, but the same competitive processes may also promote disease depending on context.
6. **Dynamic turnover and repair:** tissue homeostasis is not static. Cells are continually born, differentiate, perform functions, and are removed; injury can temporarily alter these flows and use different repair strategies.

These mechanisms are interdependent. The dossier therefore treats communication, feedback, mechanics, metabolism, population dynamics, and cell fate as candidate explanatory dimensions—not as independent universal requirements.

## 3. Evidence register

### E-001 — Tissue homeostasis is dynamic cell-population flux

- **Source:** O'Brien, L. E. (2022). “Tissue Homeostasis and Non-Homeostasis: From Cell Life Cycles to Organ States.” *Annual Review of Cell and Developmental Biology*, 38, 395–418. DOI: 10.1146/annurev-cellbio-120420-114855.
- **Source type:** Peer-reviewed review.
- **Relevant synthesis:** Epithelial tissues maintain function through linked cell life-cycle stages: birth, differentiation, mature function, and death. Homeostasis involves continuous turnover, while injury, altered demand, and remodeling can move tissues into temporary non-homeostatic states.
- **Why it matters:** Integrity cannot be operationalized as unchanging cell membership. Measures must distinguish stable function from static composition and allow for regulated turnover.
- **Limitations:** Review focuses primarily on epithelial organs and skeletal muscle; it is not a universal account of every tissue.
- **Follow-up:** Identify measurable cell birth, differentiation, extrusion/death, spatial distribution, and tissue function variables for a specific tissue model.
- **Record:** https://pmc.ncbi.nlm.nih.gov/articles/PMC10182861/

### E-002 — Cell competition can support quality control but has context-dependent outcomes

- **Source:** van Neerven, S. M. & Vermeulen, L. (2023). “Cell competition in development, homeostasis and cancer.” *Nature Reviews Molecular Cell Biology*, 24, 221–236.
- **Source type:** Peer-reviewed review.
- **Relevant synthesis:** Cell populations interact through fitness-dependent processes; less-fit or abnormal cells may be eliminated by fitter neighbors. Such processes contribute to tissue renewal and quality control.
- **Why it matters:** Cooperation at tissue scale does not imply that every cell persists or benefits equally. Individual-cell persistence and collective tissue integrity can diverge.
- **Limitations:** “Fitness” is context-dependent and cannot be reduced to a single universal cell score. Mechanisms and consequences vary by tissue and disease state.
- **Follow-up:** Define the selected tissue context and examine how cell competition is measured, what triggers it, and when it becomes tumor-promoting rather than protective.
- **Record:** https://www.nature.com/articles/s41580-022-00538-y

### E-003 — Cell competition mechanisms include metabolic, proteostatic, and mechanical signals

- **Source:** Lavalou, J., Kulakova, K., Subramaniam, Y. J. & Piddini, E. (2025). “Mechanisms of cellular fitness and cell competition: Towards an integrated view.” *Current Opinion in Cell Biology*, article 102571.
- **Source type:** Peer-reviewed review.
- **Relevant synthesis:** The review integrates pathways involving metabolites and systemic signals, proteostasis, and mechanical exchange in determining competitive outcomes.
- **Why it matters:** Relative cellular fitness may be communicated through multiple channels. A model based only on a generic neighbor-coupling term would omit important mechanistic distinctions.
- **Limitations:** This is a synthesis of a rapidly developing field, not evidence that one integrated mechanism operates identically across all tissues.
- **Follow-up:** Retrieve and classify the primary studies supporting each mechanism; record species, tissue, perturbation, measured outcome, and uncertainty.
- **Record:** https://www.sciencedirect.com/science/article/pii/S0955067425001097

### E-004 — Tissue mechanics and connectivity are coupled to tissue function

- **Source:** Mao, Y. & Wickström, S. A. (2024). “Mechanical state transitions in the regulation of tissue form and function.” *Nature Reviews Molecular Cell Biology*, 25, 654–670. DOI: 10.1038/s41580-024-00719-x.
- **Source type:** Peer-reviewed review.
- **Relevant synthesis:** Tissue mechanical states change with cell behavior and connectivity; mechanical properties in turn influence cell movement, tissue deformation, development, homeostasis, repair, and disease.
- **Why it matters:** Physical integrity is not merely a graph of information exchange. Geometry, force transmission, adhesion, and material properties can constrain and regulate the system.
- **Limitations:** Mechanical state analogies to solids and liquids are explanatory tools, not proof that tissues are literal equilibrium materials or that one mechanical variable determines function.
- **Follow-up:** Identify candidate mechanical measurements and distinguish direct force/strain data from inferred mechanical state.
- **Record:** https://pubmed.ncbi.nlm.nih.gov/38600372/

### E-005 — Cell-cell communication is multi-channel and state-dependent

- **Source:** Su, J. et al. (2024). “Cell–cell communication: new insights and clinical implications.” *Signal Transduction and Targeted Therapy*, 9, 196.
- **Source type:** Peer-reviewed review.
- **Relevant synthesis:** Cell communication includes direct contact, ligand-receptor interactions, secreted signals, extracellular matrix and other routes. Signal production, transmission, reception, and downstream response are distinct processes.
- **Why it matters:** A future information model must distinguish signal availability, transport, reception, interpretation, and resulting behavior. A communication edge alone is not a sufficient biological representation.
- **Limitations:** Broad review; mechanisms differ by cell type, tissue, developmental stage, and measurement platform.
- **Follow-up:** Build a mechanism-to-observable map and distinguish direct measurements from inferred ligand-receptor interactions.
- **Record:** https://pmc.ncbi.nlm.nih.gov/articles/PMC11382761/

### E-006 — Negative feedback can stabilize tissue cell populations

- **Source:** “Endocytosis as a stabilizing mechanism for tissue homeostasis.” *Proceedings of the National Academy of Sciences* (2018).
- **Source type:** Primary research article.
- **Relevant finding as summarized in the article:** A cell-signaling circuit involving diffusible growth factors and endocytosis provides negative feedback; increased abundance of a cell type can reduce the signal that promotes its own growth and survival.
- **Why it matters:** It provides a concrete, testable example of how local interactions can generate population-level regulation without a central controller.
- **Limitations:** This is a specific proposed mechanism and model context, not evidence that endocytosis is the universal stabilizer of tissue homeostasis.
- **Follow-up:** Retrieve the full primary article and its experimental/model details; extract variables, perturbations, controls, and quantitative predictions before using it as a baseline.
- **Record:** https://pmc.ncbi.nlm.nih.gov/articles/PMC5828590/

### E-007 — Mechanotransduction couples physical cues to biochemical and metabolic responses

- **Source:** “Cellular mechanotransduction in health and diseases: from molecular mechanism to therapeutic targets.” *Signal Transduction and Targeted Therapy* (2023).
- **Source type:** Peer-reviewed review.
- **Relevant synthesis:** Cells sense physical cues including pressure, fluid shear, tensile force, extracellular-matrix stiffness, and viscosity; these cues can influence biochemical signaling, metabolism, repair, fibrosis, and tumor-related processes.
- **Why it matters:** Physical conditions can carry information and alter cellular behavior. The same pathway may be beneficial in one regime and pathological when stimulation is excessive or persistent.
- **Limitations:** Review emphasizes diverse mechanisms and disease associations; association alone does not establish causality for a specific tissue.
- **Follow-up:** Identify specific mechanosensors and causal perturbation studies relevant to the tissue selected in WP-003.
- **Record:** https://www.nature.com/articles/s41392-023-01501-9

### E-008 — Stem-cell mechanics coordinate with signaling and transcription

- **Source:** Fiore, V. F., Almagro, J. & Fuchs, E. (2025). “Shaping epithelial tissues by stem cell mechanics in development and cancer.” *Nature Reviews Molecular Cell Biology*, 26, 442–455.
- **Source type:** Peer-reviewed review.
- **Relevant synthesis:** Adult stem cells balance self-renewal and differentiation; mechanical forces coordinate with signaling and transcriptional networks to regulate division, migration, and differentiation.
- **Why it matters:** Tissue repair and maintenance involve coordinated processes across length and time scales rather than a single scalar state.
- **Limitations:** Focuses on epithelial tissue and stem-cell mechanics; cannot be generalized without evidence.
- **Follow-up:** Map the mechanisms and primary evidence relevant to one selected epithelial tissue.
- **Record:** https://www.nature.com/articles/s41580-024-00821-0

### E-009 — Cell competition can protect or promote pathology

- **Source:** van Luyk, M. E. et al. (2024). “Cell competition in primary and metastatic colorectal cancer.” *Oncogenesis*, 13, 28.
- **Source type:** Peer-reviewed review.
- **Relevant synthesis:** Cell competition may contribute to removal of abnormal cells and tumor suppression, but can also promote tumor progression depending on context, cell state, and environment.
- **Why it matters:** “More competition” or “stronger selection” cannot be assumed to improve collective integrity. A model must permit beneficial and harmful outcomes.
- **Limitations:** Focused on colorectal cancer; context-specific conclusions should not be generalized to healthy tissue or other organs.
- **Follow-up:** Identify contextual variables that reverse the sign of the effect and test whether baseline models can represent those regimes.
- **Record:** https://www.nature.com/articles/s41389-024-00530-5

## 4. Preliminary cross-cutting conclusions

The sources support the following cautious conclusions:

- **Integrity is dynamic:** tissue-level stability can coexist with substantial cell turnover and changing cell composition.
- **Cooperation is not uniform altruism:** collective function can depend on replacement, differentiation, competition, and elimination of some cells.
- **Communication is not equivalent to coordination:** signals must be produced, transmitted, received, interpreted, and coupled to state-dependent responses.
- **Information is physically embodied:** chemical gradients, contact, mechanical forces, geometry, and resource flows can all influence behavior.
- **Feedback can stabilize or destabilize:** negative feedback is a plausible stabilizing mechanism, but feedback sign and strength depend on context and delays.
- **Selection is ambivalent:** cell competition can preserve tissue quality or contribute to pathological outcomes.
- **Homeostasis is not one fixed point:** tissues may occupy different viable steady or metastable states and transition between them after changes in demand or injury.

These are literature-level syntheses, not yet operational definitions or causal conclusions for a selected tissue.

## 5. Important disagreements and open questions

1. How should “individual integrity” be measured when cells can differentiate, divide, migrate, or be eliminated as part of healthy tissue function?
2. Which collective outputs should define tissue integrity: barrier function, architecture, transport, contractility, secretion, regeneration, or tissue-specific combinations?
3. Under what conditions does cell competition protect tissue, and when does it favor aggressive clones or pathology?
4. How do mechanical, metabolic, and biochemical signals interact, and which interactions are causal versus correlated?
5. What are the relevant spatial and temporal scales for feedback, repair, and adaptation?
6. Can a model reproduce both homeostatic maintenance and recovery after disturbance without being tuned separately to every outcome?
7. What measurements would discriminate local feedback, resource limitation, mechanical regulation, and evolutionary selection?
8. What does a proposed Fource/CUC formulation predict that an established baseline does not?

## 6. Candidate baseline model families for WP-004

No model is selected or implemented by this dossier. The following families should be evaluated for suitability:

- **Population-balance / cell-life-cycle models:** track cell states, division, differentiation, migration, and loss.
- **Feedback-control models:** represent signaling loops, delays, gain, and regulatory stability.
- **Reaction-diffusion / spatial signaling models:** represent local signal production, transport, degradation, and response.
- **Resource-limited population models:** represent nutrient/energy availability, competition, and growth constraints.
- **Mechanochemical models:** couple cell/tissue mechanics to signaling and cell behavior.

Model selection must follow the chosen tissue and observables, not the existing simulator's convenience.

## 7. Evidence quality and next retrieval actions

This first pass is weighted toward review articles. It does not yet provide a balanced inventory of primary studies, negative findings, measurement technologies, or tissue-specific evidence.

WP-002 should continue by:
- selecting one tractable epithelial tissue context for a focused evidence map;
- retrieving primary studies behind E-001 through E-009;
- recording species, tissue, cell types, intervention, control, measurement, sample size, and reported limitations where available;
- separating direct observation from computational inference;
- searching explicitly for contradictory and null results;
- identifying reproducible datasets suitable for independent model comparison.

## 8. Disposition

**WP-002 status:** IN PROGRESS — SCOPING PASS RECORDED  
**Scientific conclusion:** NONE  
**Model selected:** NONE  
**Simulator changes authorized:** NO  
**Next safe action:** Complete a tissue-specific primary-study evidence map and then proceed to WP-003 operational definitions.  
**Independent review:** NOT YET PERFORMED
