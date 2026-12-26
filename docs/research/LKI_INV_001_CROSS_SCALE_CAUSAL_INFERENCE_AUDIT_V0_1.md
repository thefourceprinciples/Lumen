# LKI-INV-001 — WP-003.7 Cross-scale causal-inference audit

**Version:** 0.1  
**Status:** PROVISIONAL INTERNAL AUDIT — HUMAN REVIEW REQUIRED  
**Scope:** Intestinal epithelial integrity and recovery; no universal biological claim.  
**Basis:** WP-002 through WP-003.6, including the measurement dictionary and adversarial evidence sweeps. This is a narrative audit, not a systematic review or independent reanalysis.

## 1. Question

Which regulatory relationships are necessary for local integrity, which are compensatory, and which become harmful when timing, magnitude, or context changes?

## 2. Causal vocabulary

- Association: variables covary; direction and confounding remain unresolved.
- Perturbation: an intervention changes an endpoint; off-target effects and altered injury severity remain possible.
- Necessity: removing a factor impairs a specified outcome in the tested context. Redundancy can mask necessity.
- Sufficiency: adding a factor produces a specified outcome in the tested context; this does not establish necessity.
- Mediation: evidence links an intervention to an outcome through a specified intermediate; pathway expression alone is insufficient.
- Compensation: a response offsets damage or loss; its presence does not establish complete restoration.
- Durable recovery: function persists over a declared follow-up interval; acute closure alone is insufficient.

## 3. Cross-scale audit

| Relationship | Evidence anchor | Supported interpretation | Unresolved alternative |
|---|---|---|---|
| Coverage and barrier sealing | WP-003.3, Gookin et al. 2003 | Restitution and sealing can dissociate in injured porcine ileum | Assay and tissue context; not a universal threshold |
| Repeated injury and remodeling | WP-003.4, Seidelin et al. 2024; Johnson et al. 2012 | Inflammation and remodeling can follow different trajectories | Human signatures do not prove fibrosis; mouse results are model-specific |
| Microbial metabolism and host environment | WP-003.5, Byndloss et al. 2017 | Microbiota-associated metabolic signaling can constrain expansion of selected bacteria in mice | Antibiotic effects, community context, and indirect pathways |
| Neural regulation and permeability | WP-003.6, Costantini et al. 2010 | Vagal stimulation altered barrier-associated outcomes in a burn model | Perfusion, motility, inflammation, and timing may mediate effects |
| Circadian state and regeneration | WP-003.6, Stokes et al. 2017 | Clock-related regulation can influence regeneration in the tested model | Feeding, activity, phase, and injury context |
| Growth signaling and regeneration | WP-003.6, IGF-1/mTORC1 irradiation study; obesity stem-cell study | Proliferation and intrinsic stem-cell function need not align | Different injury, exposure, and endpoint contexts |
| Inflammation control and repair | WP-003.6, corticosteroid study | Suppressing inflammation can coexist with impaired regeneration | Model, dose, timing, and cell-type effects |

These rows summarize prior dossiers, not independent replication or formal causal grades. Verify primary sources and intervention details before upgrading any claim.

## 4. Evidence gaps

- Independent replication across laboratories, species, donors, sexes, ages, and intestinal regions is uneven.
- Human evidence often consists of observational samples or ex-vivo preparations; these do not establish whole-organism causality.
- Multiple interventions can change initial injury severity, perfusion, motility, or immune state simultaneously.
- Long-term functional recovery, repeat challenge, and adverse outcomes are less consistently measured than acute markers.
- Microbiome composition, metabolite concentration, tissue exposure, and functional output are distinct.
- Innervation, lymphatic drainage, endocrine context, and adaptive immunity remain incompletely integrated.
- The evidence set is selected, not systematically searched; publication bias and missing null results remain possible.

## 5. Causal review checklist

For each proposed link record the system boundary, population, perturbation, comparator, timing, dose or magnitude, endpoint, uncertainty, and source. Distinguish direct from indirect effects. Record whether the intervention precedes the outcome, whether baseline injury is comparable, and whether rescue or independent perturbation supports the pathway. Document missing controls, null results, alternative explanations, and replication status.

Do not infer necessity from correlation, sufficiency from necessity, mediation from expression, or durable recovery from a short-term marker.

## 6. Competing explanations

1. Local epithelial interactions may suffice for some recovery outcomes.
2. Niche-mediated compensation may preserve function temporarily despite ongoing damage.
3. Systemic signals may alter local resources or inflammatory conditions without directly controlling epithelial cells.
4. Time-dependent feedback may change the sign of an effect across injury and recovery phases.
5. Multiple mechanisms may yield the same observed endpoint.

These explanations can coexist. A model should state which observations would discriminate among them.

## 7. Candidate discriminating observations

- Compare coverage with functional permeability and a longer recovery trajectory.
- Separate initial injury severity from subsequent recovery.
- Compare a targeted perturbation with appropriate controls and, where available, an independent rescue.
- Measure the proposed mediator and relevant competing pathways rather than inferring them from an endpoint.
- Test whether an effect persists across defined contexts and whether it reverses with timing.
- Preserve cases where the proposed mechanism is unnecessary, ineffective, or harmful.

These are criteria for interpreting published evidence and future approved computational work, not authorization for biological experiments.

## 8. Implications for model comparison

Compare local-autonomous, niche-coupled, systemic-forcing, time-varying, and multi-timescale explanations against the same declared observations. Include ordinary feedback, resource-limited population, reaction-diffusion, and control models as baselines. Evaluate fit, predictive discrimination, uncertainty, and failure cases before considering any Fource-A/CUC advantage.

No single scalar integrity score is validated. Maintain separate outcomes for cell viability, coverage, junctions, permeability, transport, lineage dynamics, and durable recovery.

## 9. Disposition

Proceed to provisional model-comparison planning, not simulator modification. Retain the source-verification and replication backlog. No universal mechanism, clinical recommendation, or promotion of a hypothesis to established fact is authorized.

## 10. Next work package

WP-004.1 — Competing model families and discriminating predictions. Define a common observation set, model boundaries, baseline explanations, falsifiers, and evaluation criteria before implementing any model. Seek steward review of the plan.
