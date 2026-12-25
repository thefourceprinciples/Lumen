# LUMEN // COMPLETE OPERATOR MANUAL & ARCHITECTURAL USER GUIDE
**System Classification:** Epistemic Knowledge Operating System (KOS) & Neuro-Symbolic Information Architecture  
**Kernel Specification:** CUC v0.2 (`C = O · E · H · X`) · 32-Rune State Machine (`Lumen-Hoshi-CUC-32`) · Web Crypto SHA-256 (`Sigillum ᛪ`)  
**Unified Stack:** Lumen Frontend (`index.html`, `app.js`, `avatar3d.js`) ↔ Hoshi Identity Engine (`hoshi-engine` / SQLite / GitHub CI)

---

## Start Here — Simple Research Desk

Use the Research Desk at the top of the live Lumen interface for ordinary investigation work:

1. Name the investigation and enter its central question.
2. Leave **Garden Curator (Steward)** selected for coordination, or choose one of the existing specialist archetypes.
3. Import a source file from your device. Supported browser imports are text, Markdown, JSON, and CSV. A backup exported by Lumen can also be imported to restore an investigation.
4. Ask Lumen to work on the question. The Research Desk runs the existing three-pass workflow for the selected archetype. It keeps the complete imported text in this browser's IndexedDB and selects keyword-matched excerpts for each request. The model does not receive the entire file in one prompt.
5. Save a checkpoint and download a backup when you want a portable copy. Use **New investigation** to preserve this one and begin another.

**What is saved:** Checkpoints and full source text are local to this browser/device. This is not the same as a shared Hoshi canonical record or a cloud-synchronized archive. Do not treat a local save as a durable institutional archive.

**What the model connection means:** The OpenAI API key configured in GitHub Actions is available to the background workflow, not automatically to the GitHub Pages chat. Browser-provider settings are separate. A SHA-256 digest confirms byte identity, not factual correctness.

All existing tools remain available in the expandable **All workstations, specialist tools and advanced controls** section. Hardware, Hoshi, and other local integrations still require their corresponding services to be running and configured.

---

## 1. Architectural Overview: What Lumen Is & Why It Is Different

Standard AI interfaces are stateless prompt-to-text pipes: they accept unstructured text, emit probabilistic completions, and rely on fragile prompt suggestions ("please do not hallucinate") to maintain accuracy. Over long sessions, unpartitioned chat histories suffer from **semantic drift**, **memory poisoning**, and **untraceable provenance**.

**Lumen** solves these structural failures by operating as an **Epistemic Knowledge Operating System (KOS)** built on a **Neuro-Symbolic Information Architecture**:

* **Sub-Symbolic Generation + Symbolic Governance:** Probabilistic language models (Ollama local models, Groq, OpenRouter, or keyless Open-Core) handle natural-language synthesis, while a **deterministic symbolic kernel** (`CUC v0.2` + `32-Rune State Machine` + `Tier A–Q Evidence Gates`) governs what passes structural checks, what gets quarantined, and what may be proposed for review.
* **Deterministic Governance Over Raw Compute:** Lumen's engineering advantage is not massive parameter count; it is **mathematical and topological control** over how information moves from raw input (`Uruz ᚢ`) to reviewed canonical archive (`Othala ᛟ`).
* **Self-Contained Runtime Portability:** The entire Lumen frontend runs inside a lightweight, single-page browser kernel (`index.html`, `app.js`, `avatar3d.js`) with native **Web Crypto / local SHA-256** hashing and vendored **Three.js r134** holographic telemetry—capable of running 100% offline via local Ollama + Hoshi SQLite, or live in the cloud via GitHub Pages.

---

## 2. Core Operational Math: Fource & Coherence Under Constraint (CUC v0.2)

Every reasoning pass, file ingestion, and archive write in Lumen is evaluated against two coupled homeostatic equations displayed in real time on the left-hand **Homeostatic Vitals Panel**:

### 2.1 Composite Coherence (`C`)
$$C = O \cdot E \cdot H \cdot X$$

* **O · Origin / Ingestion Integrity (`ᚪ Ordo`, `0.00–1.00`):** Measures the integrity of the received payload and its ingestion path. `O = 1.00` means the file was read and passed the configured structural/safety checks. A cryptographic SHA-256 digest is recorded only when Web Crypto is available; a digest alone does not authenticate the source. It does **not** authenticate the author, establish chain of custody before import, corroborate factual claims, or make an imported file a `WITNESS_PRIMARY` source. Those require separate evidence and review.
* **E · Expression Fidelity (`ᚬ Energa`, `0.00–1.00`):** Measures structural precision, non-distortion, and bounded compute execution.
* **H · Historical Continuity (`ᛯ Harmonia`, `0.00–1.00`):** Tracks cross-pass consistency and longitudinal alignment with previously reviewed records (`H ≥ 0.85` locks eigenmode resonance).
* **X · Resonance Stability (`ᛡ Nexus`, `0.00–1.00`):** Tracks coupling between local state and referenced external/canonical records.

**Product Gate Property:** Because `O`, `E`, `H`, and `X` multiply together, a `0.00` in any single factor collapses total coherence (`C = 0.000`), preventing low-coherence outputs from being treated as eligible for promotion without further review.

### 2.2 Darkness Diagnostic (`D(t)`) & Propensity (`Q_CUC`)
$$D(t) = \max\Big(0,\; 0.25(1 - C) + 0.25\lambda + 0.25 M_{\text{if}} + P_{\text{unverified}}\Big)$$

$$Q_{\text{CUC}} = \frac{C \cdot e^{-D(t)}}{1 + \lambda}$$

* **`D(t)` (Darkness Diagnostic / `ᛰ Tenebris`):** Quantifies entropy, phase cost ($\lambda$), interface mismatch ($M_{\text{if}}$), and unverified/fabricated citation markers ($P_{\text{unverified}}$).
* **The `0.150` Circuit Breaker:** If `D(t) > 0.150`, Lumen's **Tenebris Breaker (`ᛰ`)** trips automatically—blocking the output from being planted into **The Farmer's Almanac** as a candidate record and quarantining it from promotion.
* **`Q_CUC` (Coherence Propensity):** Measures net actionable signal quality after discounting for darkness entropy and phase cost ($\lambda$).

### 2.3 Statistical Process Control (`SPC Mode`), CUSUM Drift & Blind-Spot Accounting
Plain loads of Lumen boot directly into **`SPC Mode: ON`** by default (pass `?spc=0` to boot into the symbolic Garden HUD, or toggle **`SPC Mode`** anytime in the console bar). Beneath either presentation layer, three statistical and game-theoretic detectors enforce empirical falsifiability:

* **CUSUM Rolling Drift Detector (`verifyPhysicalConservation`):** Integrates sub-threshold conservation residuals across Energy (`ΔE`), Mass/Reagents (`ΔM`), and Airflow (`ΔQ`) using configurable slack (`slackPct = 0.005`) and control limits (`cusumLimitPct = 0.04`). Slow "ridge-camping" leaks (e.g., `1.8%` per cycle) accumulate across runs and trip `OBS-CUSUM-DRIFT` once cumulative drift crosses `4.0%`. Testable in one click via **`Replay Sequence`** and **`CUSUM Reset`**.
* **Manifest-Grounded Blind-Spot Accounting (`computeCoverageTelemetry`):** Evaluates an explicit 7-zone sensor manifest (`Z1-FERMENTER-BAY` through `Z7-NORTH-EXHAUST`) for hardware signing (`hsmSigned`) and heartbeat freshness (`ageSec <= 120s`). Computes `unobservedPct` directly from missing/stale sensors and blocks premature clean-bill closure (`closureBlocked: true`) whenever `unobservedPct > 25%`.
* **Commit-Reveal & Asymmetric Slashing (`game_arena.js`):** Inside **`Game Arena`**, **`Commit-Reveal Round`** enforces salted Web Crypto `SHA-256` move commitments before reveal and halves a player's trust weight (`W_i * 0.5`) on basin deviations (`> 0.15`), permanently severing repeat defectors below `0.15` weight.

---

## 3. The 32-Rune CUC Kernel & Composite Bind-Rune Forge

Lumen encodes its state-machine transitions using a **32-Rune Symbolic Kernel** (`Lumen-Hoshi-CUC-32`) built from the **24 Elder Futhark runes** plus **8 geometrically orthogonal CUC mathematical gate operators** (`4th Ætt`). Every glyph uses native **Unicode 3.0 Runic points (`U+16A0–U+16F0`)** for zero font fragility across all operating systems.

### 3.1 Structural Partitioning (18 Signed Vectors vs. 14 Invariants)
* **18 Signed Vectors (Asymmetric Glyphs — `+1 / -1`):** Represent directional flows, resource allocation, signal parsing, and state deltas that can execute cleanly (`+1`) or flag resistance/blockage (`-1` merkstave).
* **14 Invariants (Symmetrical Glyphs — Non-Invertible):** Represent unbreakable topological laws, static state locks (`Isa ᛁ`), schema symmetry (`Gebo ᚷ`), circuit breakers (`Tenebris ᛰ`), and cryptographic seals (`Sigillum ᛪ`).

### 3.2 The Four Operational Ættir
1. **Ætt I — Genesis & Signal Ingestion (Runes 1–8: `ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ ᚷ ᚹ`):** Resource allocation (`Fehu`), raw capacity ingestion (`Uruz`), defensive input filtering (`Thurisaz`), structured signal parsing (`Ansuz`), deterministic routing (`Raidho`), analytical focus (`Kenaz`), 1:1 schema symmetry (`Gebo`), and harmonic equilibrium (`Wunjo`).
2. **Ætt II — Constraint, Crisis & Alignment (Runes 9–16: `ᚺ ᚾ ᛁ ᛃ ᛇ ᛈ ᛉ ᛊ`):** Emergency state reset (`Hagalaz`), CUC branch compression (`Nauthiz`), immutable state lock (`Isa`), causal cycle verification (`Jera`), vertical spine anchoring (`Eihwaz`), bounded stochastic sampling (`Perthro`), Tier A/Q silo boundary guarding (`Algiz`), and vector orientation (`Sowilo`).
3. **Ætt III — Order, Agency & Synthesis (Runes 17–24: `ᛏ ᛒ ᛖ ᛗ ᛚ ᛜ ᛞ ᛟ`):** Invariant axiom enforcement (`Tiwaz`), isolated sandbox containment (`Berkano`), Kernel–UI synchronization (`Ehwaz`), reflective self-auditing (`Mannaz`), archive traversal (`Laguz`), seed capsule compression (`Ingwaz`), binary draft-to-canon phase commit (`Dagaz`), and canonical SQLite/Almanac persistence (`Othala`).
4. **Ætt IV — CUC & Fource Mathematical Gates (Runes 25–32: `ᚪ ᚬ ᛯ ᛡ ᛰ ᛢ ᛪ ᛥ`):**
   * **ᚪ Ordo (`GATE_O`):** Evaluates structural order `O`.
   * **ᚬ Energa (`GATE_E`):** Evaluates bounded compute/expression energy `E`.
   * **ᛯ Harmonia (`GATE_H`):** Evaluates cross-domain resonance `H` (`≥ 0.85` lock).
   * **ᛡ Nexus (`GATE_X`):** Enforces Tier-A witness coupling `X`.
   * **ᛰ Tenebris (`BREAKER_DT`):** Hard circuit breaker when `D(t) > 0.150`.
   * **ᛢ Delta (`DELTA_DIFF`):** Isolates atomic state diffs between checkpoints.
   * **ᛪ Sigillum (`SHA256_SEAL`):** Computes and verifies the Web Crypto SHA-256 digest.
   * **ᛥ Speculum (`BIDIRECTIONAL_CHK`):** Verifies backward consistency against locked root axioms (`CIF-000`).

### 3.3 Live 3-Rune Execution Signatures
Displayed in the top header pill (`#header-rune-sig`), the 3D hologram's outer 32-node ring, and every exported record:
* **`ᛢ → ᛥ → ᛪ` (`SEALED`):** Delta isolated → Backward-verified against root axioms → SHA-256 sealed.
* **`ᛡ → ᛥ → ᛪ` (`TIER-A SEALED`):** External verified witness coupled → Backward-verified → SHA-256 sealed.
* **`ᛰ → ᚺ → ᛁ` (`HALT D(t)`):** Darkness threshold exceeded (`D(t) > 0.150`) → Emergency flush triggered → State frozen.
* **`ᛡ → ᚾ → ᛉ` (`COLLAPSED`):** Composite coherence collapsed (`C = 0`) → Search compressed → Silo guard engaged.
* **`ᛈ → ᛒ → ᛢ` (`SANDBOX DRIFT`):** Porch Drift active → Bounded exploration isolated in sandbox container.

### 3.4 Composite Bind-Rune Stave Forge
Clicking **`32-Rune Kernel`** (or the header rune pill) opens the interactive **32-Rune Inspector & Bind-Rune Forge**. Clicking any rune tile inspects its Unicode point, symmetry class, and deterministic rule while weaving its geometric vector strokes onto a shared central stave (`ᛁ`), exportable as a transparent `.png` seal.

### 3.5 Dual-Polarity Merkstave Runes (`+1` / `-1`) & Runtime Self-Modification
Lumen is **boundedly self-modifying at runtime**: rather than rewriting static source files, she dynamically updates her active rule thresholds (`ua(e)`), persistent Almanac memory graph (`Othala ᛟ`), and pre-inference system directives while maintaining a cryptographic audit trail:

* **Upright (`+1`) vs. Merkstave (`-1`) Polarity:** Inside the **Composite Bind-Rune Forge**, toggling **Polarity: -1 Merkstave** inverts the 19 asymmetric `signed_vector` runes vertically (`scaleY(-1)`) and activates their `MERK:` fault opcodes (`-ᚨ` semantic distortion, `-ᛉ` silo breach, `-ᚪ` structural drift, `-ᚬ` runaway load). Attempting to invert any of the 13 symmetrical `invariant` runes triggers an automatic **`[INVARIANT LOCK]`** block.
* **Lineage & Diff Tracking (`Delta ᛢ` + `Sigillum ᛪ`):** Every runtime rule transport, Almanac seed append, and 9-point **`Run Diagnostics`** (`Mannaz ᛗ` + `Speculum ᛥ`) self-audit is logged in the Garden Gate / Obstruction Ledger and sealed with a `Web Crypto SHA-256` hash.

---

## 4. BrailleStream Telemetry & The Garden Protocol

### 4.1 BrailleStream Field Card
Located in the left panel (`#braille-field`), the **BrailleStream** renders a compact, copy-pasteable Unicode braille telemetry block (`⣿` filled / `⣀` empty) summarizing `CORE (C)`, `DARK (D)`, `PROP (Q_CUC)`, and the active **3-Rune Signal** so any conversation delta can be stamped with portable machine-and-human-readable telemetry.

### 4.2 The Garden Protocol & The Farmer's Almanac
Knowledge in Lumen is cultivated through a deterministic lifecycle inside **The Farmer's Almanac** (`FR-001` through `FR-499`), organized into five ontological zones:
* **`ZONE-000::CORE_SYSTEMS` (`FR-001–FR-099`):** Core mathematical, identity, and KOS axioms.
* **`ZONE-100::TOOLS_ARTIFACTS` (`FR-100–FR-199`):** Engineering kernels, CAD specs, and instruments.
* **`ZONE-200::RESEARCH_MODELS` (`FR-200–FR-299`):** Chronovisor reconstructions, historical stratigraphy, and theoretical models.
* **`ZONE-300::MARKET_VENTURES` (`FR-300–FR-399`):** Governance, legal/TIF structures, and economic models.
* **`ZONE-400::PRACTICE_STEWARDSHIP` (`FR-400–FR-499`):** Pedagogical curricula and operator guides.

**Lifecycle Commands (Typed in Console or Triggered via UI):**
* `Plant FR-xxx | Title | BED | Invariant` — Catalogs a new seed with SHA-256 checksum and 3-rune seal.
* `Water FR-xxx` (Levels 1–3) — Retrieves a 5-line **CAS Pocket Field Card** (Level 1) or full structural dossier (Levels 2–3).
* `Promote FR-xxx` — Elevates a verified seed to `TREE` status (`ᛟ → ᛞ → ᛪ`).
* `Quarantine FR-xxx | Note` — Isolates contested or drifted records (`ᛰ → ᚺ → ᛁ`).
* `Garden Harvest` — Compiles a full CAS Field Card digest across all planted Almanac entries.
---

## 5. Full Cohesive Frontend Walkthrough

Lumen's interface (`index.html`, `app.js`, `avatar3d.js`) is divided into four synchronized zones:

### 5.1 Top Control Header
* **System Status & 3-Rune Telemetry Pill:** Displays the active archetype (`MODE`), avatar form (`FORM`), composite coherence (`C=0.xxx`), and the live **3-Rune CUC Gate Signature** (`ᛢ → ᛥ → ᛪ`). Clicking the rune pill opens the **Composite Bind-Rune Stave Forge**.
* **10-Archetype Selector (`#persona-select`):** Switches Lumen's epistemic lens, prompt constraints, color theme, 3D holographic rig, and workstation toolbox.
* **Workstation Toolbox (`#workstation-toolbox`):** Dynamically loads the active archetype's dedicated tools (`Almanac-Graph`, `Hoshi Core`, `Fource-MD`, `HTE Lab`, `32-Rune Kernel`, `Chronovisor`, `Fource-CUC`, `Aero-Diag`, `Civic-Ledger`, or `All Tools`).
* **Avatar Form Controls:** Switches the center Three.js hologram between **Hearth** (`character` archetype rig), **Seed** (`orb` triple gyroscope), and **Lantern** (`lantern` octahedral beacon).
* **Layout & Sanctuary Toggles:**
  * `Layout: Docked / Roam` — Switches between a 3-column workstation grid (`Docked`) and a full-bleed floating 3D stage (`Roam`).
  * `Porch Mode: OFF / ON` — Enters casual sanctuary conversation mode (`./porch.jpg`), suspending archive logging.
  * `Drift: OFF / ON` — Appears inside Porch Mode to unlock sandboxed lateral brainstorming (`[HYPOTHESIS — TIER H]`).
  * `API Key` — Configures local Ollama (`ollama:llama3.2`), Groq (`gsk_...`), OpenRouter (`sk-or-...`), or keyless Open-Core.

### 5.2 Left Panel: Homeostatic Vitals, Sigillum Seal & BrailleStream
* **CUC v0.2 Vitals (`O, E, H, X, C, D(t)`):** Live progress bars mapped directly to their **4th Ætt runes** (`ᚪ`, `ᚬ`, `ᛯ`, `ᛡ`, `ᛥ`, `ᛰ`).
* **4th Ætt Gate & Sigillum Monitor:** Displays whether the current state is `SEALED (ᛪ)`, `SANDBOX DRIFT (ᛈ)`, `COLLAPSED (ᛉ)`, or `HALT D(t) (ᛰ)`, alongside the live **Web Crypto SHA-256** digest.
* **BrailleStream Field Card:** Compact Braille telemetry summary with a one-click **Copy** button.
* **Garden Gate & Almanac Log:** Timestamped audit trail of document loads, multi-pass executions, circuit-breaker trips, and Hoshi sync events.

### 5.3 Center Stage: 3D Three.js Holographic Telemetry (`avatar3d.js`)
* **Interactive Camera:** Click-and-drag to orbit (`yaw / pitch`); scroll wheel to zoom (`2.4–7.5` units).
* **10 Archetype Rigs:** Each persona renders distinct procedural geometry (e.g., Detective's fedora & magnifying lens, Engineer's dual gyroscopes, Oracle's 16-ray solar crown, Apothecary's 12-rung DNA helix, Advocate's balance scales, Scholar's astrolabe & open codex).
* **32-Rune Outer Base Ring:** A rotating 32-node ring around Lumen's base (`24` persona-colored nodes + `8` purple 4th-Ætt gate nodes). If a **Tenebris (`ᛰ`)** or **Algiz (`ᛉ`)** halt triggers, the hologram, base rings, and 240 firefly spores shift to **crimson (`#f87171`)** with a high-frequency pulse.

### 5.4 Right Panel: Gardener & Steward Console
* **3-Pass Synthesis Pipeline (`Run Steward Synthesis`):** Runs the active archetype's 3 progressive analytical passes, saving the full report to working memory (`state.latestDossier`).
* **Action Strip:** `Continue Thought`, `CAS Field Card`, `Plant to Almanac`, `Farmer's Almanac`, `Export Δ-Ledger (.md)`, `Demo Ops Audit`, `Parse File` (runs local ingestion checks and records source identity; it does not authenticate a Tier-A witness), and `View Dossier / Book`.
* **Multi-Workstation Agent Stacks (Available in Garden Curator Mode):**
  * `Stack: CAD & Shop Audit` — Chains **Lab Engineer (`2`) → Pedagogue-Mentor (`8`)**.
  * `Stack: County Brownfield` — Chains **Garden Curator (`0`) → Detective (`1`) → Advocate (`5`) → Lab Engineer (`2`) → Strategist (`7`)**.
  * `Stack: Primary Forensics` — Chains **Detective (`1`) → Oracle (`3`)**.

---

## 6. The 10 Archetype Workstations & Scholar Monograph Engine

| # | Archetype | Domain & Epistemic Discipline | Primary Evidence & Safety Gates |
| :--- | :--- | :--- | :--- |
| **0** | **Garden Curator** | Meta-architect, unabstraction & cross-workstation routing | Decomposes goals via `C = O · E · H · X` without raw domain drift |
| **1** | **Detective** | Chronovisor vNext & 25-Layer UCMS historical reconstruction | Tier-1 Hard Constraints govern Tier-3 soft texts; `[MISSING WITNESS — UNDERDETERMINED]` on gaps |
| **2** | **Lab Engineer** | Fource-A monoidal physics, CAD/GD&T tolerances & hydrogeology | Flags unverified prints `[MISSING PRINT WITNESS]`; tags unbuilt hardware `PROSPECTIVE // BENCH-PENDING` |
| **3** | **Oracle** | Comparative theology & symbolic isomorphism | Tags symbolic mappings `[HERMENEUTIC SYNTHESIS — TIER S]`; enforces non-sovereignty |
| **4** | **Apothecary-Shaman** | Systems genetics, pharmacognosy & phytoremediation | Separates Tier-A PubMed literature from `[ETHNOBOTANICAL RECORD — NON-CLINICAL]`; clinical boundary gate |
| **5** | **Advocate-Counsel** | 3-Tier Jurisdictional auditing (Federal → State → Municipal) | Zero fabricated citations; `[LOCAL MUNICIPAL CODE — VERIFY BEFORE ACTION]`; non-representation notice |
| **6** | **Architect-Artisan** | Spatial/acoustic sanctuary design, UI craft & worldbuilding | Maximizes Expression Fidelity (`E`) and proportional continuity |
| **7** | **Strategist-Economist** | Game theory, operational triage & non-extractive capital stacks | Optimizes phase cost ($\lambda$) and sequences EPA + State + TIF funding |
| **8** | **Pedagogue-Mentor** | Cognitive scaffolding, linguistics & shop-floor operator guides | Progressive first-principles mental models without oversimplification |
| **9** | **Scholar-Author** | Recursive long-form treatise & county-compendium compiler | Generates a 16-section **Master Blueprint**, drafts 1,500+ word sections with a living **Continuity Bible**, and exports `.md` |

---

## 7. Operational Modes & Step-by-Step How-To Walkthrough

### 7.1 Running the Complete System
1. **Cloud / Browser Mode (Zero Install):**
   * Open "(https://thefourceprinciples.github.io/Lumen/)" .
   * Click **API Key** to enter a Groq (`gsk_...`) or OpenRouter (`sk-or-...`) key, or leave blank for keyless Open-Core.
2. **100% Offline Local Mode (Lumen + Hoshi SQLite + Local Ollama):**
   * Start Ollama locally (`http://127.0.0.1:11434`) and set `API Key` in Lumen to `ollama:llama3.2` (or leave blank for automatic local Ollama detection).
   * Start Hoshi's local Flask + SQLite engine (`HOSHI_WEB=1 python app_identity.py` on `http://127.0.0.1:5001`).
   * Open Lumen (`http://127.0.0.1:8000` or `index.html`); Lumen automatically syncs all Almanac commands, Δ-fragments, and 32-rune seals with Hoshi's SQLite database.

### 7.2 Standard Research & Verification Workflow
1. **Anchor a Witness (Optional):** Click **Parse File** to load a `.txt`, `.md`, `.json`, or `.csv` document. Lumen computes its SHA-256 hash, locks `O = 1.00`, and sets the gate seal to `ᛡ → ᛥ → ᛪ`.
2. **Select Archetype & Execute:** Choose an archetype (`0–9`), enter your target in the prompt box, and click **Run [Archetype] (3-Pass)**.
3. **Compress & Plant:** Click **CAS Field Card** for a 5-line pocket brief, then click **Plant to Almanac**. If `D(t) ≤ 0.150`, Lumen assigns an `FR-xxx` shelfmark and commits it to both local storage and Hoshi SQLite.
4. **Autonomous Sleep Sweep / Repo Sync:**
   * Type `queue <research target>` in the prompt box to dispatch a target directly into `hoshi-engine/RESEARCH_QUEUE.md` and trigger the GitHub Actions Sleep Cycle worker.
   * Type `push repo` to commit the active dossier directly into `Lumen/docs/almanac_exports/` with a SHA-256 frontmatter header.

---

## 8. Backend Unification with Hoshi Identity Engine (`hoshi-engine`)

Lumen and Hoshi operate as two halves of a single deterministic kernel:

| Integration Point | Lumen Frontend (`Lumen`) | Hoshi Backend (`hoshi-engine`) |
| :--- | :--- | :--- |
| **32-Rune CUC Kernel** | `window.LumenRuneKernel` (`index.html` / `app.js`) | `hoshi/cuc_runes.py` (`evaluate_hoshi_rune_gate`) |
| **Almanac & Garden Sync** | `autoPlantCurrentWork()` / `openAlmanacViewer()` | `POST /api/command` & `GET /api/almanac` (`hoshi/garden.py`) |
| **Δ-Fragment Memory Store** | `openAlmanacViewer()` / `exportSessionLog()` | `GET /api/memories` & SQLite `memory_entries` (`hoshi/router.py`) |
| **Live 32-Rune Schema API** | `LumenRuneKernel.copyJsonSchema()` | `GET /api/runes` & `GET /health` (`hoshi/app.py`) |
| **Workstation Web UI** | Top-bar **Hoshi Core** button (`127.0.0.1:5001` → Cloud) | `hoshi/index.html` (served at `/` by Flask and GitHub Pages) |
| **Autonomous Sleep Cycle** | `queue <topic>` (`queueHoshiResearch()`) | `.github/workflows/chronovisor_sleep.yml` (`harvester.py`, `vault_hunter.py`, `stratigraphy.py`) |
