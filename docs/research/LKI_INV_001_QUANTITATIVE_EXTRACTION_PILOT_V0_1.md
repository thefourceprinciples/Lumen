# LKI-INV-001 — WP-003.2 Quantitative Evidence Extraction Pilot: Epithelial Barrier Recovery

**Investigation:** LKI-INV-001 — Conditions for Cooperative Integrity in Living Systems  
**Work package:** WP-003.2  
**Version:** 0.1  
**Status:** PRELIMINARY EXTRACTION PILOT — NOT A SYSTEMATIC REVIEW OR META-ANALYSIS  
**Scope:** Selected primary studies of intestinal epithelial injury and barrier recovery.  
**Parent records:** WP-002.2 barrier evidence sweep; WP-003 operational definitions; WP-003.1 measurement dictionary.

## 1. Purpose and extraction policy

This pilot tests whether the current evidence record can be upgraded from narrative summaries to source-verified study-level records. It extracts experimental context, group sizes, perturbations, assays, time points, reported numerical outcomes, and limitations from three primary studies.

The studies are deliberately not pooled. They differ in species, anatomical context, preparation, perturbation, assay, and outcome. Two human studies use related experimental ischemia-reperfusion approaches from a partly overlapping author group and institution; independence or cohort overlap is not established here. They must not be described as independent replications without further investigation.

Extraction rules:
- Preserve source-reported units, summary statistics, and p-values.
- Do not reconstruct individual-level observations from group means.
- Do not estimate unreported sample sizes or effect sizes.
- Distinguish “not reported in the accessible source” from “not performed.”
- Do not equate structural, permeability, electrical, and cellular-damage endpoints.
- Record negative or discordant findings rather than averaging them away.

## 2. Study E-001 — Human jejunal ischemia-reperfusion: shedding and re-epithelialization

### Citation verification

Derikx JPM, Matthijsen RA, de Bruïne AP, van Bijnen AA, Heineman E, van Dam RM, Dejong CHC, Buurman WA. “Rapid Reversal of Human Intestinal Ischemia-Reperfusion Induced Damage by Shedding of Injured Enterocytes and Reepithelialisation.” *PLOS ONE*. 2008;3(10):e3428. DOI: 10.1371/journal.pone.0003428. PMID: 18927609; PMCID: PMC2561292.

Primary source: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0003428

### Design and context

- Human surgical tissue model using jejunal segments removed during pancreatico-duodenectomy.
- 30 patients; 12 female and 18 male; median age 68.5 years, range 35–79.
- A 5–6 cm jejunal segment was subjected to 30 minutes of ischemia followed by reperfusion.
- Tissue was collected after ischemia and at 25, 60, and 120 minutes of reperfusion.
- This is an experimental model using tissue otherwise removed during surgery; it is not a prospective study of whole-organ intestinal ischemia in patients.
- The accessible report describes within-segment pre-ischemia measurements and sequential tissue sampling; a separate sham group is not reported in the abstracted design.

### Measurements and results

| Measure | Reported result | Interpretation boundary |
|---|---|---|
| I-FABP arteriovenous concentration gradient | Increased from 290 ± 46 pg/mL before ischemia to 3,997 ± 554 pg/mL immediately after ischemia; declined to 1,143 ± 237 pg/mL within 1 hour of reperfusion | Marker of enterocyte membrane damage/release, not a direct permeability assay |
| Histology and M30 apoptosis marker | At 25 min reperfusion, injured mature enterocytes were observed shedding into the lumen | Supports cell removal; does not alone quantify barrier function |
| Epithelial continuity | Barrier described as resealed within 60 min reperfusion | Structural/functional interpretation reported by authors; measurement differs from dual-sugar permeability |
| Time course | Tissue sampled at 25, 60, and 120 min reperfusion | Short acute window; no durable follow-up |

### Extraction limits

- The study provides a useful human observation of shedding followed by epithelial resealing.
- It does not directly report a dual-sugar permeability trajectory or TEER measurement.
- The reported I-FABP values are mean ± SEM; raw individual-level data and confidence intervals were not extracted here.
- Sample availability is constrained by surgical resection and the model's short observation window.
- The study cannot establish that the same kinetics occur in intact, non-resected bowel or after longer ischemia.

### WP-003.1 traceability

MD-01 epithelial continuity; MD-06 cell/population dynamics; MD-07 extrusion and gap closure. It does not directly satisfy MD-03 or MD-04 functional permeability measurement.

## 3. Study E-002 — Human jejunal ischemia-reperfusion: dual-sugar permeability and junctional recovery

### Citation verification

Schellekens DHSM, Hundscheid IHR, Leenarts CAJI, Grootjans J, Lenaerts K, Buurman WA, Dejong CHC, Derikx JPM. “Human small intestine is capable of restoring barrier function after short ischemic periods.” *World Journal of Gastroenterology*. 2017;23(48):8452–8464. DOI: 10.3748/wjg.v23.i48.8452. PMID: 29358855; PMCID: PMC5752707.

Primary source: https://www.wjgnet.com/1007-9327/full/v23/i48/8452.htm

### Design and context

- Human experimental jejunal ischemia-reperfusion model during pancreatico-duodenectomy.
- 23 patients overall: 13 contributed dual-sugar test data (10 ischemia-reperfusion protocol and 3 sham); histology data were obtained from 10 other patients.
- Ischemia: 30 minutes in a 6 cm jejunal segment.
- Reperfusion samples: immediately after ischemia, after 30 minutes, and after 120 minutes.
- Internal untreated jejunal tissue served as a control.
- The dual-sugar protocol injected lactulose and L-rhamnose directly into an isolated jejunal segment; plasma concentrations were measured using HPLC-MS.
- Structural assessments included histology, ZO-1/occludin/E-cadherin immunofluorescence, and electron microscopy with lanthanum nitrate.

### Measurements and results

| Time/condition | L/R ratio (mean ± reported error) | Reported interpretation |
|---|---:|---|
| Control | 0.20 ± 0.09 | Reference condition |
| Immediately after 30 min ischemia | 0.16 ± 0.05 | Not significantly different from control; P = 0.80 |
| 30 min reperfusion after ischemia | 0.75 ± 0.10 | Increased permeability; reported P < 0.01 in figure description |
| 120 min reperfusion after ischemia | 0.17 ± 0.06 | No longer significantly different from control |

Additional observations:
- Lanthanum nitrate was observed entering paracellular spaces after ischemia, despite no significant change in the dual-sugar ratio at that time point.
- At 30 minutes reperfusion, junctional staining was irregular/disrupted and the L/R ratio was elevated.
- At 120 minutes reperfusion, junctional staining and lanthanum localization were described as restored, alongside normalization of the L/R ratio.
- I-FABP and citrulline-related measurements were also reported; they should remain separate from permeability outcomes.

### Important discordance

At the immediate post-ischemia time point, electron microscopy indicated paracellular junctional disruption, while the dual-sugar L/R ratio did not significantly differ from control. These assays do not measure identical physical phenomena, have different spatial/temporal sensitivities, and may differ in sensitivity to focal or transient defects.

This is a result to preserve, not resolve by selecting whichever assay better fits a preferred interpretation.

### Extraction limits

- The dual-sugar data came from 10 ischemia-reperfusion participants and 3 sham participants; histology was drawn from a separate group of 10 patients. Do not assume all modalities were measured in the same individuals.
- Means and standard errors are reported; raw individual data, confidence intervals, and complete effect-size estimates were not extracted.
- The experimental preparation is localized and short-term. It does not establish long-term recovery or whole-organ outcomes.
- The 2017 study shares institution and several authors with the 2008 human experimental model. Whether participant cohorts overlap is not established in this pilot. Treat as related evidence, not confirmed independent replication.

### WP-003.1 traceability

MD-01 epithelial continuity; MD-02 junctional organization; MD-04 tracer permeability; selected MD-11/MD-13 outcomes only where directly measured. The study does not provide TEER data.

## 4. Study E-003 — Rat ileal ischemia-reperfusion: permeability and tight-junction localization

### Citation verification

Inoue K, Oyamada M, Mitsufuji S, Okanoue T, Takamatsu T. “Different Changes in the Expression of Multiple Kinds of Tight-Junction Proteins during Ischemia-Reperfusion Injury of the Rat Ileum.” *Acta Histochemica et Cytochemica*. 2006;39(2):35–45. DOI: 10.1267/ahc.05048. PMID: 17375208; PMCID: PMC1828083.

Primary source: https://pmc.ncbi.nlm.nih.gov/articles/PMC1828083/

### Design and context

- 22 male Wistar rats, 8–9 weeks old, 230–250 g.
- Ischemia induced by occlusion of a branch of the superior mesenteric artery supplying the terminal ileum.
- FITC-dextran 4 kDa was administered intraluminally; plasma concentration was measured by fluorescence spectrophotometry.
- Tight-junction protein localization was assessed by immunohistochemistry/immunoconfocal microscopy.
- Five animals were used as uninjured controls; five animals each were assessed at 1, 6, and 24 hours post-reperfusion; two animals were assessed at 48 hours for selected localization observations.
- The source reports no substantial inter-animal variability in the observed injury/recovery pattern among the groups of five, but this is not a substitute for a formal estimate of between-animal variance.

### Measurements and results

| Time after reperfusion | Epithelial morphology / junctions | FITC-dextran 4 kDa |
|---|---|---|
| 1 hour | Marked mucosal injury and villous denudation; surface junction proteins absent from denuded areas | Plasma concentration significantly increased |
| 6 hours | Surface largely re-covered by flattened epithelial cells; junctional patterns partly irregular | Concentration decreased from 1-hour value |
| 24 hours | Villi remained contracted/blunted; reticular localization of ZO-1, occludin, claudin-1, -3, and -5 resembled control | No significant difference from control |
| 48 hours | Claudin-2 distribution was still not fully returned to its original spatial pattern | No 48-hour permeability group of five; only two animals were used for selected localization observations |

Additional interpretation:
- Early surface recovery was attributed mainly to migration of surviving epithelial cells rather than proliferation, based on BrdU labeling patterns.
- Claudin-2 and claudin-4 behaved differently from several other junction proteins during recovery.
- Barrier permeability returned to a value not significantly different from control by 24 hours, while some morphological and junction-protein distribution features remained altered.

### Extraction limits

- Small groups: n=5 at major time points, n=5 controls, and n=2 for selected 48-hour observations.
- All animals were male Wistar rats; sex-specific or strain-general conclusions cannot be drawn.
- FITC-dextran plasma concentration is an assay-specific readout; it is not numerically interchangeable with human dual-sugar ratios or TEER.
- The 48-hour sample is too small to support a strong population-level inference.
- “Not significantly different from control” does not prove equivalence or complete restoration.

### WP-003.1 traceability

MD-01 epithelial continuity; MD-02 junctional localization; MD-04 tracer permeability; MD-06 cell dynamics. The study does not establish organ-level or durable functional recovery.

## 5. Cross-study comparison: what can and cannot be concluded

### 5.1 Convergent observations

Across these three studies, the evidence supports a limited statement: intestinal epithelial injury can be followed by rapid epithelial shedding/migration and recovery of selected structural or permeability outcomes in particular experimental contexts.

- Human surgical-segment studies show acute shedding and epithelial resealing over a short reperfusion window.
- A separate human study reports dual-sugar permeability elevation at 30 minutes reperfusion and values no longer significantly different from control by 120 minutes.
- The rat ileum study reports permeability improvement over 6–24 hours, while some junctional protein distributions remain atypical at later time points.

### 5.2 Non-equivalent outcomes

The studies do not measure the same thing:
- I-FABP release indicates enterocyte injury.
- Histology and epithelial continuity describe tissue structure.
- M30 staining supports apoptosis-associated cell identification.
- Immunofluorescence describes junction-protein localization.
- Electron microscopy with lanthanum nitrate visualizes tracer access to paracellular spaces at sampled sites.
- Dual-sugar ratios estimate permeability in a localized human experimental protocol.
- FITC-dextran plasma concentration estimates passage of a different tracer in a rat model.

These outcomes must remain separate in any data table or model evaluation.

### 5.3 Discordance and potential counterexamples

1. In the 2017 human study, electron microscopy showed lanthanum penetration after ischemia while the dual-sugar ratio was not significantly different from control.
2. In the rat study, permeability was no longer significantly different from control at 24 hours, while villous morphology remained contracted/blunted and claudin-2 localization had not fully returned to the original pattern.
3. In the 2008 human study, epithelial resealing was reported within 60 minutes, but the study did not use the same dual-sugar functional permeability endpoint as the 2017 study.

These findings argue against treating coverage, junction localization, molecular permeability, and cellular injury as interchangeable or perfectly synchronized.

## 6. Evidence quality and unresolved extraction fields

This is a focused extraction pilot, not a formal risk-of-bias assessment. Remaining tasks include:
- obtain and archive full source PDFs and supplementary material;
- verify exact statistical sample size for every endpoint and time point;
- extract raw values or digitizable distributions where permitted and justified;
- record confidence intervals or calculate them only from sufficient reported data;
- inspect exclusions, missing samples, and attrition;
- determine whether the 2008 and 2017 human cohorts overlap;
- search for independent replication and studies with non-recovery, delayed recovery, or persistent barrier dysfunction under comparable perturbations;
- verify corrections, retractions, and updated bibliographic metadata.

No meta-analysis is appropriate from these three studies.

## 7. Provisional findings for the investigation

1. **Cell removal can precede restoration of epithelial continuity.** Survival of every constituent cell is not a valid tissue-integrity criterion.
2. **Structural continuity does not establish functional sealing.** Direct functional measurement is required.
3. **Different barrier assays can disagree at the same nominal time point.** Measurement sensitivity, sampled area, tracer properties, and temporal resolution must be retained.
4. **Different endpoints recover on different schedules.** A single “recovery time” is misleading unless attached to a specified endpoint.
5. **Short-term restoration does not establish durable resilience.** The selected studies have acute observation windows.
6. **The human evidence is promising but narrow.** It uses controlled surgical-segment models and should not be generalized to severe clinical ischemia, chronic inflammation, or all intestinal regions.
7. **The animal study adds temporal and mechanistic detail but is small and sex-limited.** It cannot independently establish human recovery kinetics.

## 8. Next sweep

WP-003.2 should continue with a deliberately adversarial search for:
- studies where epithelial coverage returns but permeability remains abnormal;
- studies where permeability normalizes while structural or molecular markers remain altered;
- prolonged or repeated injury with incomplete recovery;
- independent human or ex-vivo replication;
- null findings and assay disagreement;
- regional differences (jejunum, ileum, colon) and model-transfer failures.

Only after that should a quantitative evidence table be considered for a narrowly defined, comparable subset.

## 9. Authorization boundary

This document records literature extraction only. It does not authorize simulator modification, wet-lab work, human or animal experimentation, clinical recommendations, or automatic promotion of claims.
