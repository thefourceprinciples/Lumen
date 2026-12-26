# LKI-INV-001 — WP-003.1 Measurement Dictionary and Evidence-to-Measure Traceability

**Investigation:** LKI-INV-001 — Conditions for Cooperative Integrity in Living Systems  
**Work package:** WP-003.1  
**Version:** 0.1  
**Status:** PROVISIONAL MEASUREMENT SPECIFICATION — NOT A VALIDATED ASSAY STANDARD  
**Scope:** Intestinal epithelial maintenance and recovery; source records are preliminary and require bibliographic and quantitative verification.  
**Parent specification:** `LKI_INV_001_OPERATIONAL_DEFINITIONS_V0_1.md`

## 1. Purpose

This document translates WP-003 concepts into candidate observable measurements and links each measurement family to evidence already recorded in the investigation. It is a traceability aid, not a claim that every listed measure is suitable for every model or that the current corpus supports pooled quantitative analysis.

Three rules govern its use:

1. A measure is evidence about a defined property, not the property itself.
2. Measures with different physical meanings, spatial scales, or assay conditions must not be merged merely because they are all called “integrity.”
3. No threshold, weighting, or universal reference range is introduced without source-backed justification.

## 2. Measurement record contract

Every future dataset or model output should carry the following fields. Unknown values must be explicit; do not fill gaps by inference.

| Field | Definition |
|---|---|
| `measure_id` | Stable identifier for the measure |
| `construct` | Biological construct being investigated |
| `observable` | Directly recorded quantity or categorical observation |
| `assay_protocol` | Protocol, instrument, reagent, and version |
| `unit` | SI or assay-defined unit, including normalization |
| `biological_unit` | Cell, clone, crypt, tissue region, organ, etc. |
| `spatial_resolution` | Smallest resolvable location and sampled area |
| `temporal_resolution` | Sampling interval, duration, and event timing |
| `context` | WP-003 context tuple and relevant covariates |
| `reference` | Comparator/baseline and how it was selected |
| `uncertainty` | Technical and biological variation; interval/statistical method |
| `missingness` | Missing observations, exclusions, censoring, and handling |
| `confounders` | Known or plausible alternative influences |
| `provenance` | Source, raw-data identifier, processing, analyst, date |
| `threshold` | Source-backed threshold or `NOT_ESTABLISHED` |
| `interpretation_limit` | What this measure cannot establish |

## 3. Candidate measurement dictionary

### MD-01 — Epithelial coverage and continuity

- **Construct:** Structural continuity of a bounded epithelial region.
- **Observable:** Fraction of the defined epithelial boundary or surface covered by epithelial cells; number, area, and spatial distribution of visible gaps.
- **Candidate units:** Dimensionless fraction or percentage; gap count per defined length/area; gap area in `µm²`.
- **Methods:** Histology, whole-mount imaging, live microscopy, validated image segmentation.
- **Resolution:** Must report section/field dimensions, sampling strategy, segmentation threshold, and whether gaps are transient or fixed-time snapshots.
- **Cannot establish:** Tight-junction sealing, permeability, transport, or durable function.
- **Traceability:** WP-002.2 B-001/B-002; WP-002.3 X-004/X-005; WP-002.6 V-002.
- **Key caveat:** A continuous surface can remain functionally permeable.

### MD-02 — Junctional organization

- **Construct:** Spatial organization of epithelial junctional complexes.
- **Observable:** Localization, continuity, distribution, and where justified abundance of specified proteins (for example ZO-1, occludin, selected claudins).
- **Candidate units:** Membrane-to-cytoplasm intensity ratio; junctional continuity fraction; spatial colocalization metrics; normalized protein abundance.
- **Methods:** Immunofluorescence/confocal microscopy, immunohistochemistry, immunoblotting or membrane fractionation, electron microscopy where justified.
- **Resolution:** Report antibody, specificity/validation, imaging settings, segmentation, normalization, and anatomical region.
- **Cannot establish:** Functional barrier permeability from abundance or localization alone.
- **Traceability:** WP-002.2 B-001/B-002/B-003; WP-002.4 S-001; WP-002.3 X-004.
- **Key caveat:** Individual junction proteins may change differently; do not collapse them into one “junction score” without validation.

### MD-03 — Ionic barrier properties (TEER/TER)

- **Construct:** Net electrical resistance to ionic passage across a monolayer or tissue preparation.
- **Observable:** Transepithelial electrical resistance or conductance, with blank/support correction and area normalization where applicable.
- **Candidate units:** `Ω·cm²` for area-normalized resistance; `mS/cm²` or stated conductance units when conductance is reported.
- **Methods:** Epithelial voltohmmeter or Ussing chamber; specify electrode type/position, current/frequency, temperature, medium, exposed area, equilibration, blank subtraction, and time course.
- **Resolution:** Usually an area-averaged value; report sampled area and temporal sampling.
- **Cannot establish:** Molecular-size-selective permeability, location of a focal leak, or the separate contribution of paracellular and transcellular pathways.
- **Traceability:** WP-002.2 B-004 and related barrier assay entries; methods sources [METH-01], [METH-02], [METH-03].
- **Key caveat:** TEER reflects net ionic resistance, not a direct universal measurement of all barrier routes. Temperature, medium composition, electrode geometry, cell coverage, and support resistance affect results.

### MD-04 — Tracer permeability / molecular flux

- **Construct:** Passage of a defined tracer across a specified epithelial boundary.
- **Observable:** Receiver-compartment concentration over time, cumulative transported mass, flux, or apparent permeability coefficient, as appropriate to the protocol.
- **Candidate units:** `µg/mL`, amount/time, amount/(area·time), or `cm/s` for a validated apparent permeability coefficient.
- **Methods:** FITC-dextran, mannitol, lactulose, inulin, PEG, or other explicitly identified tracers; Ussing chamber, Transwell, or in-vivo probe assay.
- **Resolution:** State tracer molecular weight, hydrodynamic size/charge where known, dose/concentration, sampling interval, donor/receiver volumes, exposed area, and route.
- **Cannot establish:** A universal permeability value independent of tracer, intestinal region, route, transit, distribution, and clearance.
- **Traceability:** WP-002.2 B-001/B-002 and other barrier entries; WP-002.6 V-002; methods sources [METH-01]–[METH-04].
- **Key caveat:** Different tracers probe different size/charge and transport regimes. In-vivo blood/urine probe assays also depend on dosing, transit, distribution, and renal handling.

### MD-05 — Electrophysiological transport

- **Construct:** Net epithelial ion transport under specified conditions.
- **Observable:** Short-circuit current, potential difference, and response to specified secretagogues, inhibitors, or substrates.
- **Candidate units:** `µA/cm²` for area-normalized short-circuit current; `mV` for potential difference.
- **Methods:** Ussing chamber or validated electrophysiological platform.
- **Cannot establish:** Barrier integrity alone; transport and resistance are distinct outcomes.
- **Traceability:** WP-002.2 methods discussion and [METH-01].
- **Key caveat:** Report the imposed conditions and pharmacological protocol; do not infer a specific transporter mechanism from current alone.

### MD-06 — Cell population and lineage dynamics

- **Construct:** Renewal, persistence, replacement, and fate of cell populations.
- **Observable:** Cell/clone counts, clone-size distribution, lineage contribution, proliferation, differentiation, apoptosis, and migration.
- **Candidate units:** Cells per defined region; clone fraction; events per area/time; lineage contribution fraction; time-to-event.
- **Methods:** Lineage tracing, fate mapping, live imaging, pulse-chase labeling, validated cell-state markers.
- **Cannot establish:** Collective tissue function from cell counts or clone persistence alone.
- **Traceability:** WP-002.1 entries 1–10; WP-002.3 X-001–X-005.
- **Key caveat:** Clonal persistence is not equivalent to individual-cell integrity; cell loss may be regulated and tissue-supportive.

### MD-07 — Extrusion, apoptosis, and gap closure

- **Construct:** Regulated removal of cells and local restoration of epithelial continuity.
- **Observable:** Extrusion events by mode (live/dead where established), location, event rate, duration, gap area/lifetime, and closure trajectory.
- **Candidate units:** Events/(area·time); seconds/minutes per event; gap area in `µm²`; closure fraction over time.
- **Methods:** Live imaging, validated death/viability reporters, cell-boundary imaging, local junctional imaging.
- **Cannot establish:** Successful tissue repair from extrusion frequency alone.
- **Traceability:** WP-002.3 X-001–X-005; WP-002.6 V-002.
- **Key caveat:** Cell removal and gap closure are separate events and must be measured separately.

### MD-08 — Mechanical state

- **Construct:** Local forces, tension, deformation, and mechanical properties relevant to epithelial organization.
- **Observable:** Force/tension estimates, cell shape/deformation, tissue strain, matrix stiffness, or validated mechanosensitive pathway response.
- **Candidate units:** Depends on method; examples include `Pa`, `N/m`, displacement, strain fraction, or calibrated proxy units.
- **Methods:** Calibrated force sensors, traction-force methods, laser ablation with validated inference, atomic-force microscopy, optogenetic perturbation, or other method-specific techniques.
- **Cannot establish:** Mechanical causation from morphology or pathway-marker abundance alone.
- **Traceability:** WP-002.3 X-001/X-002; WP-002.4 S-001/S-007.
- **Key caveat:** Different methods estimate different mechanical quantities. Never compare force proxies as though they were the same unit.

### MD-09 — Cell-cell communication

- **Construct:** Signal generation, transmission, reception, processing, and response between declared cell populations.
- **Observable:** Ligand/receptor abundance or activity, spatial signal distribution, receptor activation, downstream response, and perturbation-dependent functional change.
- **Candidate units:** Concentration, molecule/cell, fluorescence intensity with calibration, response fraction, or time-to-response.
- **Methods:** Spatial imaging, ligand/receptor assays, reporter systems, single-cell/spatial transcriptomics, co-culture perturbation, neutralization/rescue experiments.
- **Cannot establish:** Effective information transfer or cooperation from transcript abundance or co-localization alone.
- **Traceability:** WP-002.4 S-001–S-008; WP-002.5 M-002/M-003/M-004; WP-002.6 V-001.
- **Key caveat:** A signal must be traced through production, availability, reception, response, and functional consequence where a causal claim is made.

### MD-10 — Stromal, immune, and extracellular-matrix state

- **Construct:** State and spatial organization of non-epithelial niche populations and matrix.
- **Observable:** Cell identity/state, abundance, localization, mediator release, efferocytosis, matrix composition, architecture, and mechanical properties.
- **Candidate units:** Cells per area; state fractions; mediator concentration; matrix area fraction; calibrated stiffness or fiber-orientation metrics.
- **Methods:** Flow cytometry, spatial imaging, single-cell/spatial profiling, co-culture perturbations, matrix imaging, biochemical assays, calibrated mechanical testing.
- **Cannot establish:** Cell function from abundance or marker expression alone; matrix mechanics from collagen abundance alone.
- **Traceability:** WP-002.4 S-001–S-008; WP-002.6 V-001/V-003.
- **Key caveat:** Stromal and immune populations are heterogeneous; time, location, and state must be preserved.

### MD-11 — Metabolic and resource state

- **Construct:** Availability, uptake, processing, and use of substrates and metabolic intermediates.
- **Observable:** Local substrate concentration, uptake, metabolic flux, ATP/ADP or redox measures, oxygen consumption, and metabolite profiles.
- **Candidate units:** Concentration (e.g. `µM`), flux per cell or tissue mass/time, oxygen partial pressure, ATP-related assay units as specified.
- **Methods:** Targeted metabolomics, isotope tracing, oxygen sensors, extracellular flux analysis, validated redox reporters, biochemical assays.
- **Cannot establish:** Functional resource sufficiency from bulk abundance alone.
- **Traceability:** WP-002.5 M-001–M-007; WP-002.6 V-005/V-006.
- **Key caveat:** Cell lineage, location, oxygen state, and substrate identity can change interpretation; metabolite abundance is not metabolic flux.

### MD-12 — Perfusion and oxygen delivery

- **Construct:** Vascular delivery and spatial distribution of oxygen and other transported substrates.
- **Observable:** Blood flow/perfusion, vascular density/patency, tissue oxygenation, oxygen gradients, and transport across compartments.
- **Candidate units:** Method-dependent flow units, vessel density per area, oxygen partial pressure (e.g. `mmHg`), or calibrated sensor output.
- **Methods:** Laser Doppler/speckle or other validated perfusion imaging, oxygen probes/sensors, vascular imaging, perfused microfluidic systems.
- **Cannot establish:** Cellular oxygen utilization or mitochondrial respiration from perfusion/oxygenation alone.
- **Traceability:** WP-002.4 S-002; WP-002.6 V-001–V-006.
- **Key caveat:** Delivery, diffusion, uptake, respiration, and tissue function are distinct stages.

### MD-13 — Durable collective outcome

- **Construct:** Persistence of declared tissue functions after acute repair.
- **Observable:** Repeated measurements of predeclared structural, barrier, transport, and/or physiological endpoints after the acute recovery window.
- **Candidate units:** Endpoint-specific values and trajectories; duration within reference range; recurrence rate.
- **Methods:** Longitudinal imaging, repeated functional assays, histology at declared intervals, organ-level function tests.
- **Cannot establish:** Long-term health from a single acute endpoint or a short follow-up.
- **Traceability:** Cross-cutting requirement; current WP-002 corpus has limited long-term and recurrence coverage.
- **Key caveat:** This domain is a major evidence gap, not an already established outcome panel.

## 4. Evidence-to-measure traceability matrix

| Evidence record | Directly described or reported measures | Primary construct supported | Important limit |
|---|---|---|---|
| WP-002.1 primary-study map, entries 1–10 | Clone dynamics, lineage contribution, cell-state/fate, regeneration and restitution | MD-06; selected MD-13 | Study-specific lineage systems; not a unified assay |
| WP-002.2 B-001 | FITC-dextran 4 kDa permeability; epithelial/junctional imaging | MD-01, MD-02, MD-04 | Rat ileal ischemia-reperfusion; tracer-specific |
| WP-002.2 B-002 | Mannitol clearance; epithelial restitution; junction localization | MD-01, MD-02, MD-04 | Mouse jejunum; specific ClC-2 perturbation |
| WP-002.2 B-003 | Permeability and junction/cytoskeletal measures | MD-02, MD-04, MD-08 | Systemic burn injury; pathway specificity limits |
| WP-002.2 B-004 | TEER and wound closure; actin-associated measures | MD-03, MD-07 | In-vitro epithelial monolayer |
| WP-002.3 X-001 | Crowding, live extrusion, pathway perturbation | MD-06, MD-07, MD-08 | Comparative epithelial models |
| WP-002.3 X-002 | Live imaging, optogenetic tension, myosin-II perturbation | MD-07, MD-08 | Mouse intestine and organoids |
| WP-002.3 X-003 | Energy state and extrusion selection | MD-07, MD-11 | Model-specific; intact-tissue transfer needs evaluation |
| WP-002.4 S-001/S-004 | Stromal/macrophage signals, organoid growth/repair, epithelial state | MD-09, MD-10 | Organoid and injury-specific systems |
| WP-002.4 S-002 | Endothelial/lymphatic state, vascular regrowth, niche signals | MD-09, MD-10, MD-12 | Mouse ischemia-reperfusion |
| WP-002.4 S-006/S-007/S-008 | Fibroblast states, ECM remodeling, matrix-related outcomes | MD-08, MD-09, MD-10 | Distinct model systems and disease contexts |
| WP-002.5 M-001–M-007 | Lipid/metabolite state, lineage-specific metabolism, redox, oxygen and resource sensing | MD-09, MD-11, MD-12 | Heterogeneous mouse, organoid, fly, and human-derived models |
| WP-002.6 V-001 | Endothelial/lymphatic signaling and regeneration | MD-09, MD-10, MD-12 | Mouse injury model |
| WP-002.6 V-002 | Human ex-vivo epithelial shedding and resealing | MD-01, MD-06, MD-07 | Short-term ex-vivo preparation |
| WP-002.6 V-003/V-004 | Perfused microvascular networks and nutrient transfer | MD-05, MD-12, MD-13 | Engineered systems; not native intact intestine |
| WP-002.6 V-005/V-006 | Oxygen condition, stem-cell response, tissue oxygenation/perfusion | MD-11, MD-12 | Model-specific; oxygenation not equivalent to respiration |

This matrix records traceability to the current internal evidence documents. It does not certify that each source's metadata, methods, sample sizes, or effect estimates have been independently verified.

## 5. Methodological cautions for barrier measurements

The following distinctions are supported by published methods reviews and must be retained in future protocols:

- TEER/TER reports net ionic resistance and is usually an area-averaged measurement. It does not by itself localize a leak or fully distinguish paracellular from transcellular contributions.
- Tracer-flux assays measure passage of a chosen molecule. Molecular weight, size, charge, concentration, route, timing, and receiver-compartment handling affect interpretation.
- Ussing chambers can combine electrophysiological measurements with tracer flux in an ex-vivo tissue preparation, but tissue viability, mounting, exposed area, and preparation conditions matter.
- In-vivo oral probe tests are indirect whole-organism readouts and may be influenced by gastrointestinal transit, distribution, metabolism, and renal clearance.
- Junction-protein imaging is structural evidence and should be paired with functional measurements when making a barrier-function claim.

**Methods references**
- [METH-01] Vanuytsel T, Tack J, Farre R. “The Role of Intestinal Permeability in Gastrointestinal Disorders and Current Methods of Evaluation.” *Frontiers in Nutrition* (2021). https://pmc.ncbi.nlm.nih.gov/articles/PMC8427160/
- [METH-02] “In Vitro and In Vivo Approaches to Determine Intestinal Epithelial Cell Permeability.” *Journal of Visualized Experiments* (2018). https://pmc.ncbi.nlm.nih.gov/articles/PMC6235556/
- [METH-03] “Deciphering internal and external factors influencing intestinal junctional complexes.” (2024). https://pmc.ncbi.nlm.nih.gov/articles/PMC11332634/
- [METH-04] “Tools and advanced imaging technologies for assessing intestinal epithelial barrier integrity: a systematic review.” *American Journal of Physiology-Gastrointestinal and Liver Physiology* (2025). https://journals.physiology.org/doi/10.1152/ajpgi.00447.2025

## 6. Minimum viable measurement set: proposal, not adoption

For a first bounded epithelial model, a minimal candidate panel could include:
1. epithelial coverage/continuity (MD-01);
2. one functional permeability measure selected for the model (MD-03 or MD-04, not treated as interchangeable);
3. cell population/lineage or removal dynamics (MD-06/MD-07);
4. a declared time-course extending beyond the immediate disturbance.

This is a proposed minimum for model discrimination, not a universal definition of tissue integrity. A study focused on transport, mechanics, immune/stromal signaling, or vascular delivery must add the corresponding direct measures rather than infer them from this panel.

## 7. Quantitative extraction still required

The current source summaries do not consistently contain enough information for a defensible pooled dataset. For each primary study selected for WP-003.2, extract:

- verified citation metadata, DOI/PMID, corrections/retractions;
- species, strain, sex, age, donor, region, and model;
- sample size and independent biological replicate count;
- experimental and control conditions;
- exact assay protocol, units, calibration, and sampling schedule;
- numerical results, effect sizes, uncertainty, and statistical methods;
- exclusions, missing data, and adverse/contradictory outcomes;
- raw data/code availability and replication status.

Do not digitize plots or infer sample sizes unless the source permits it; label any digitized values and uncertainty explicitly. Do not pool across incompatible assays, tracers, tissues, or contexts.

## 8. Disposition and next step

**WP-003.1 disposition:** Candidate measurement dictionary and internal evidence traceability established. It is not yet a validated ontology, harmonized dataset, or assay standard.

**Next work:** WP-003.2 should perform source-by-source quantitative extraction and metadata verification, starting with the strongest directly comparable barrier-function studies. In parallel, identify null, contradictory, and replication evidence. Model selection remains premature until the data and context fields are sufficiently complete.

**Authorization boundary:** Literature review, source verification, and measurement specification only. No simulator modification, wet-lab work, human/animal experimentation, clinical recommendation, or automatic claim promotion is authorized.
