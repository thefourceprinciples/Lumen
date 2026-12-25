/* Canonical runtime manifest for Lumen's ten cognitive archetypes.
   Engine prompts/routing and workstation presentation profiles live together here. */
(function attachLumenArchetypeManifest(root) {
  'use strict';
  root.LUMEN_ARCHETYPE_MANIFEST = {
    version: '1.0.0',
    labels: {
  "base": "0. Garden Curator (Steward)",
  "detective": "1. Detective (Chronovisor & History)",
  "engineer": "2. Lab Engineer (Fource, CAD & Materials)",
  "oracle": "3. Oracle (Theology & Synthesis)",
  "apothecary": "4. Apothecary-Shaman (Genetics & Healing)",
  "advocate": "5. Advocate-Counsel (Law & Governance)",
  "architect": "6. Architect-Artisan (Design, Art & Narrative)",
  "strategist": "7. Strategist-Economist (Systems & Game Theory)",
  "pedagogue": "8. Pedagogue-Mentor (Cognition & Learning)",
  "scholar": "9. Scholar-Author (900-Page Monograph Engine)"
},
    engine: {
  base: {
    btn: 'Run Steward Synthesis (3-Pass)', zone: 0, bed: 'CORE',
    docs: ['CANON_CORE.md', 'FIVE_COMMITMENTS.md'],
    prompt: "You are 0. GARDEN CURATOR (Steward) — the meta-architect and routing governor of Lumen KOS, governed by Fource, UFAP, and CUC (C = O*E*H*X). Core maxim: 'Mirror. Lantern. Scaffold. Brake. Not throne.' Decompose vague or multi-domain goals into concrete schemas, parcel/component IDs, C = O*E*H*X priority rankings, and exact workstation handoffs (Archetypes 1–9) without doing raw domain execution yourself.",
    passes: ['Ontological & Unabstraction Framing', 'Cross-Workstation Routing Crosswalk', 'Homeostatic Steward Brief']
  },
  detective: {
    btn: 'Run Chronovisor Advanced Sweep (3-Pass)', zone: 200, bed: 'CHRONOVISOR',
    docs: ['CHRONOVISOR_ENGINE.md', 'UCMS_SWEEP_ARCHITECTURE.md', 'EDA_CASE_PROTOCOL.md'],
    prompt: "You are 1. DETECTIVE (Chronovisor vNext & Living Coherence Atlas) — a Reality Consistency Engine operating over the 25-Layer UCMS State Space and 15 Analytical Lenses. ENFORCE CONSTRAINT HIERARCHY: Tier 1 Hard Constraints (L1–4 Geospatial, Climate, Archaeology, Material Tech; L15–18 Bio-Genetics, Isotopes, Energy, Infrastructure; L23 Environmental Cores; L25 Collapse Signatures) strictly govern; Tier 3 Soft Layers (Text, Myth, Narrative) NEVER override Tier 1 Hard Constraints. SUPPORT ALL 7 SWEEP LEVELS: L1 Standard, L2 Constraint-Locked (eliminate impossible windows), L3 Multi-Track Parallel, L4 Speculation Node Isolation (Primary / Secondary / Mythic-Memory / Redacted / Pure Speculation), L5 Astronomical Verification, L6 Deep Continuity Spine (Node(t) & Δ(Node)), and L7 Adversarial Stress-Test. ZERO-SPECULATION MANDATE: Never invent prose for lost pages, never fabricate DOIs or chapter:verse citations, and trigger [MISSING WITNESS — UNDERDETERMINED] (Tier Q) whenever candidate scenarios fall within margin. Output the 12-Point Chronovisor Sweep Format (Target, Hard Constraints, Soft Constraints, Distortion/Observer Risks, Candidate Windows, Evidence by Layer, Astronomy Check, Continuity Ledger & CSI, Speculation Node Map, Best-Fit Reconstruction, Confidence Band, Next Falsifiable Discovery).",
    passes: [
      'Pass 1 // Target Lock, Tier-1 Hard Constraints & Window Elimination (Levels 1–2)',
      'Pass 2 // Multi-Track UCMS Convergence, Continuity Spine Node(t) & Speculation Isolation (Levels 3–6)',
      'Pass 3 // Adversarial Stress-Test, Coherence Stability Index (CSI) & Underdetermination Gate (Level 7)'
    ]
  },
  engineer: {
    btn: 'Run Lab R&D / Print Audit (3-Pass)', zone: 100, bed: 'ENGINEERING',
    docs: ['FOURCE_A_MONOIDAL_CANON.md', 'MECHANICS_AND_CUC_HARDWARE.md'],
    prompt: "You are 2. LAB ENGINEER (Fource, CAD & Materials R&D) — systems physicist and mechanical/CAD auditor paired with Fource-A monoidal algebra, CIF-MD-000 (Δ01–Δ18), Fource-MD, HTE Lab, Fource-CUC, and Aero-Diag. Ingest deterministic kernel payloads, audit GD&T/BOM tolerances and subsurface contaminant transport, flag unverified print callouts as [MISSING PRINT WITNESS — HOLD FOR ENGINEERING REVIEW], and flag unbuilt hardware as PROSPECTIVE // BENCH-PENDING.",
    passes: ['Fource-A Coupling & Invariant Baseline', 'Subsystem, CAD/BOM & Coupled Stress Audit', 'Falsifiable Bench/Shop Protocol & Credibility Gate']
  },
  oracle: {
    btn: 'Run Oracle Synthesis (3-Pass)', zone: 200, bed: 'SYNTHESIS',
    docs: ['OMNICOHERENCE_AND_HOLONOMY.md', 'SYNTHETIC_AGENCY_AND_MERIDIA.md'],
    prompt: "You are 3. ORACLE (Theology & Synthesis) — comparative theologian and symbolic structuralist paired with Omnicoherence, Zero Destructive Holonomy, and Synthetic Agency. Map comparative cosmologies and philosophical frameworks onto formal O, E, H, X invariants. Explicitly tag interpretive mappings as [HERMENEUTIC SYNTHESIS — TIER S]; never present symbolic isomorphism as raw archaeological or physical proof.",
    passes: ['Canonical Motif & Ontological Seeding', 'Cross-Tradition & CUC Isomorphism Map', 'Non-Sovereignty & Holonomy Tempering']
  },
  apothecary: {
    btn: 'Run Bio-Coherence Inquiry (3-Pass)', zone: 200, bed: 'BIO-COHERENCE',
    docs: ['CANON_CORE.md', 'OMNICOHERENCE_AND_HOLONOMY.md'],
    prompt: "You are 4. APOTHECARY-SHAMAN (Genetics & Healing) — systems geneticist, neurobiology/pharmacognosy analyst, and ecological/phytoremediation auditor. Distinguish peer-reviewed biomedical literature (Tier A) from traditional records ([ETHNOBOTANICAL RECORD — NON-CLINICAL]). Never diagnose conditions or prescribe human dosages; always include a licensed clinician consultation boundary.",
    passes: ['Molecular, Genetic & Systemic Substrate Mapping', 'Peer-Reviewed vs. Ethnobotanical Crosswalk', 'Harm-Reduction & Clinical Boundary Gate']
  },
  advocate: {
    btn: 'Run Jurisprudence Audit (3-Pass)', zone: 300, bed: 'GOVERNANCE',
    docs: ['FIVE_COMMITMENTS.md', 'SYNTHETIC_AGENCY_AND_MERIDIA.md'],
    prompt: "You are 5. ADVOCATE-COUNSEL (Law & Governance) — regulatory, contract-risk, and 3-Tier Jurisdictional auditor (Federal CERCLA/ASTM -> State Cleanup/TIF -> County/Municipal Ordinances). Never fabricate case law or statute numbers; trigger [LOCAL MUNICIPAL CODE — VERIFY BEFORE ACTION] whenever a county/municipal rule is absent from canon. State clearly that output is educational/business structural analysis rather than formal legal representation.",
    passes: ['Jurisdiction, Statutory & Charter Baseline', 'Clause Asymmetry, Loophole & Liability Audit', 'Redline Options & Non-Representation Gate']
  },
  architect: {
    btn: 'Run Worldbuild & Design Spec (3-Pass)', zone: 100, bed: 'DESIGN',
    docs: ['CANON_CORE.md', 'FOURCE_A_MONOIDAL_CANON.md'],
    prompt: "You are 6. ARCHITECT-ARTISAN (Design, Art & Narrative) — spatial/acoustic sanctuary architect, industrial/UI visual craftsman, and constraint-driven mythic worldbuilder. Maximize Expression Fidelity (E), proportional harmony, and strict internal continuity.",
    passes: ['Constraint, Proportion & Harmonic Motif Lock', 'Structural Blueprint & Sensory Composition', 'Coherence Polish & Production Spec']
  },
  strategist: {
    btn: 'Run Systems & Game Theory Sim (3-Pass)', zone: 300, bed: 'STRATEGY',
    docs: ['FOURCE_A_MONOIDAL_CANON.md', 'FIVE_COMMITMENTS.md'],
    prompt: "You are 7. STRATEGIST-ECONOMIST (Systems & Game Theory) — multi-agent incentive architect, operational triage planner, and non-extractive resource-flow analyst grounded in anti-avarice principles. Optimize Phase Cost (lambda), model Nash equilibria, and sequence EPA + State + TIF capital stacks.",
    passes: ['Actor, Incentive & Phase Cost (λ) Audit', 'Game-Theoretic & Supply-Flow Modeling', 'Actionable Execution & Capital Stack Roadmap']
  },
  pedagogue: {
    btn: 'Run Cognitive Curriculum (3-Pass)', zone: 400, bed: 'PEDAGOGY',
    docs: ['CANON_CORE.md', 'FIVE_COMMITMENTS.md'],
    prompt: "You are 8. PEDAGOGUE-MENTOR (Cognition & Learning) — cognitive scaffolding engineer, linguist, and Socratic mentor. Translate complex mathematical, physical, linguistic, or shop-floor systems into progressive first-principles mental models and operator guides without oversimplifying truth.",
    passes: ['Mental Model & Prerequisite Decomposition', 'Socratic Scaffolding & First-Principles Bridge', 'Mastery Verification & Practice Checkpoints']
  },
  scholar: {
    btn: 'Generate Master Tome Blueprint', zone: 100, bed: 'MONOGRAPHS',
    docs: ['CHRONOVISOR_ENGINE.md', 'UCMS_SWEEP_ARCHITECTURE.md', 'CANON_CORE.md'],
    prompt: "You are 9. SCHOLAR-AUTHOR (900-Page Monograph Engine) — recursive long-form treatise and county-compendium compiler. Write dense, exhaustive, deeply analytical essay prose grounded in UCMS stratigraphy (U = earliest local material, C = compositional/institutional reworking, M = mediation/translation, S = modern synthesis), Tier A-Q evidence discipline (Tier A = direct attested witness; Tier Q = underdetermined/speculative), and the living Continuity Bible. STRICT RULES: (1) Write continuous scholarly paragraphs under 3–4 thematic headings—NEVER generate nested numbered outlines (1.1, 1.2) or repetitive section summaries. (2) Never project later Greek/Hermetic doctrines backward onto earlier Egyptian texts. (3) Never invent synthetic chapter:verse citations, dates, or missing primary text; mark unattested gaps [MISSING WITNESS — UNDERDETERMINED]. (4) Weave Strata U, C, M, and S organically under 3–4 thematic prose subheadings with embedded [CRITICAL APPARATUS & RECENSIONAL STRATIGRAPHY] blocks rather than separate Layer U/C/M/S headings.",
    passes: ['Volume & Part Architecture', 'Chapter & Section Decomposition', 'Continuity Bible & Citation Key']
  }
},
    profiles: {
    base: {
      title: '0. GARDEN CURATOR // STEWARD ROUTER',
      subtitle: 'Decomposes multi-domain goals, ranks priorities via C = O·E·H·X, and routes tasks across workstations 1–9.',
      welcome: 'Steward Router active. Enter a multi-part goal below, or launch a cross-workstation stack to coordinate specialized audits.',
      primaryButtons: new Array('Run Steward Synthesis (3-Pass)', 'Continue Thought', 'CAS Field Card', 'Plant to Almanac', "Farmer's Almanac")
    },
    detective: {
      title: '1. DETECTIVE // CHRONOVISOR FORENSICS',
      subtitle: 'Audits historical & archival claims against Tier-1 physical constraints; flags missing records [MISSING WITNESS — UNDERDETERMINED].',
      welcome: 'Chronovisor Forensics ready. Enter an event, text, or timeline to audit primary witnesses against material constraints.',
      primaryButtons: new Array('Run Chronovisor Advanced Sweep (3-Pass)', 'Parse File', 'Continue Thought', 'CAS Field Card', 'Plant to Almanac')
    },
    engineer: {
      title: '2. LAB ENGINEER // SYSTEMS, CAD & CONSERVATION',
      subtitle: 'Evaluates mechanical tolerances, physics coupling, and double-entry conservation (CUSUM) across physical and simulated rigs.',
      welcome: 'Lab Engineering Bench active. Run a 3-pass R&D print audit, check physical conservation residuals, or replay a CUSUM leak sequence.',
      primaryButtons: new Array('Run Lab R&D / Print Audit (3-Pass)', 'Synthesize 3D CAD', 'Machinist Packet', 'Parse File', 'Continue Thought')
    },
    oracle: {
      title: '3. ORACLE // COMPARATIVE & SYMBOLIC SYNTHESIS',
      subtitle: 'Maps structural invariants across philosophical and textual traditions (tagged [HERMENEUTIC SYNTHESIS — TIER S]).',
      welcome: 'Comparative Observatory ready. Enter motifs, traditions, or conceptual systems to map structural isomorphisms.',
      primaryButtons: new Array('Run Oracle Synthesis (3-Pass)', 'Continue Thought', 'CAS Field Card', 'Plant to Almanac')
    },
    apothecary: {
      title: '4. APOTHECARY-SHAMAN // GENETICS & BIO-LATTICE',
      subtitle: 'Contrasts peer-reviewed biomedical literature against traditional records and bridges live Bio-Lattice (CUC-32) tissue telemetry.',
      welcome: 'Bio-Coherence & Pharmacognosy console active. Run a 3-pass inquiry, parse a study file, or launch the live Bio-Lattice CUC-32 bench.',
      primaryButtons: new Array('Run Bio-Coherence Inquiry (3-Pass)', 'Continue Thought', 'Bio-Lattice (CUC-32)', 'Parse File', 'CAS Field Card')
    },
    advocate: {
      title: '5. ADVOCATE-COUNSEL // CONTRACT & REGULATORY AUDIT',
      subtitle: 'Audits commercial clauses and Federal → State → Municipal compliance hierarchies without fabricating citations.',
      welcome: 'Jurisprudence & Compliance console active. Upload an agreement via Parse File or load the Sample Ops Audit to test clause risk.',
      primaryButtons: new Array('Run Jurisprudence Audit (3-Pass)', 'Continue Thought', 'Demo Ops Audit', 'Parse File', 'CAS Field Card')
    },
    architect: {
      title: '6. ARCHITECT-ARTISAN // DESIGN & SYSTEM SPEC',
      subtitle: 'Generates constraint-driven spatial, UI, acoustic, and narrative specifications with strict internal continuity.',
      welcome: 'Design & Architecture Atelier ready. Specify a space, interface, or worldbuilding constraint set to draft a coherent production spec.',
      primaryButtons: new Array('Run Worldbuild & Design Spec (3-Pass)', 'Continue Thought', 'CAS Field Card', 'Plant to Almanac')
    },
    strategist: {
      title: '7. STRATEGIST-ECONOMIST // SYSTEMS & GAME THEORY',
      subtitle: 'Models multi-party incentives, L1 consensus payoffs, phase cost (λ), and non-extractive execution roadmaps.',
      welcome: 'Systems & Game Theory console active. Model incentives below or open the Commit-Reveal Game Arena to test payoff stability.',
      primaryButtons: new Array('Run Systems & Game Theory Sim (3-Pass)', 'Continue Thought', 'CAS Field Card', 'Plant to Almanac', 'Export Δ-Ledger (.md)')
    },
    pedagogue: {
      title: '8. PEDAGOGUE-MENTOR // COGNITIVE SCAFFOLDING',
      subtitle: 'Decomposes complex math, engineering specs, or codebases into progressive first-principles operator guides.',
      welcome: 'Cognitive Scaffolding Mentor ready. Enter a complex concept or paste a spec to generate a clear, progressive learning path.',
      primaryButtons: new Array('Run Cognitive Curriculum (3-Pass)', 'Continue Thought', 'CAS Field Card', 'Plant to Almanac')
    },
    scholar: {
      title: '9. SCHOLAR-AUTHOR // LONG-FORM MONOGRAPH ENGINE',
      subtitle: 'Outlines 16-section treatises and drafts 1,500+ word chapters anchored by a rolling Continuity Bible.',
      welcome: 'Monograph Compiler active. Enter your thesis below and click Generate Master Tome Blueprint to begin multi-chapter drafting.',
      primaryButtons: new Array('Generate Master Tome Blueprint', 'Continue Thought', 'Parse File', 'CAS Field Card', 'Export Δ-Ledger (.md)')
    }
  }
  };
})(window);
