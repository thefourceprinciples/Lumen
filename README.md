# Lumen — Deterministic Epistemic Workstation & SPC Verification Runtime

[![DOI](https://zenodo.org/badge/github/1468046295.svg)](https://doi.org/10.5281/zenodo.25135578)

Gage Fry. (2026). thefourceprinciples/Lumen: Lumen v1.0.0-spc — Deterministic SPC Telemetry, CUSUM Drift & Commit-Reveal Runtime (Version v1.0.0-spc) [Computer software].

## Live Demo & Falsifiable Verification Surface

* **Live Browser Console (Boots into `SPC Mode: ON` by default):** (https://thefourceprinciples.github.io/Lumen/)
* **What It Does:** A deterministic AI verification workstation, Statistical Process Control (SPC) drift monitor, and cryptographic provenance gate. Paste a SHA-256 audit payload from **Fource-MD Kernel** or **Chronovisor** into **2. Systems & CAD Engineer** or **1. Historical Forensics**, or run live conservation & commit-reveal benchmarks directly in the browser.
* **Full Technical & Operator Manual:** [USER_GUIDE.md](USER_GUIDE.md) | **Backend Engine:** (https://thefourceprinciples.github.io/hoshi-engine/hoshi/index.html)

> **AI & Agent Discovery:** [`llms.txt`](https://github.com/thefourceprinciples/Lumen/blob/main/llms.txt) · [A2A `agent-card.json`](https://github.com/thefourceprinciples/Lumen/blob/main/.well-known/agent-card.json) · [`governance.json`](https://github.com/thefourceprinciples/Lumen/blob/main/.well-known/governance.json)

**Lumen** is a self-contained, browser-based **Epistemic Knowledge Operating System (KOS) and verification runtime** with pinned local visualization assets and no required runtime CDN. Instead of trusting raw LLM outputs or incomplete operational claims, Lumen wraps local and cloud models (Ollama, Groq, OpenRouter) inside a deterministic rule engine that **integrates slow sub-threshold drift (CUSUM), quantifies unmeasured blind spots, enforces salted SHA-256 Commit-Reveal consensus, and seals every audit artifact with Web Crypto `SHA-256`**.

**Formal runtime mathematics:** [Fource-A Coherence Mathematics: MATH 240-540](docs/FOURCE_MATH_SPEC.md)

---

## Core Verification & Anti-Defection Guardrails

1. **Statistical Process Control Default (`SPC Mode: ON`):** Plain loads boot directly into pure engineering telemetry (`SPC SYSTEM TELEMETRY & MARGINS`, `RAW TELEMETRY STREAM`, `AUDIT & VERIFICATION CONSOLE`), while preserving the underlying 32-opcode instruction set (`Lumen-Hoshi-CUC-32`) and optional symbolic HUD (`?spc=0`).
2. **CUSUM Rolling Drift & Double-Entry Conservation (`verifyPhysicalConservation`):** Balances inputs against outputs across Energy (`ΔE`), Mass/Reagents (`ΔM`), and Airflow (`ΔQ`). Cumulative Sum (`CUSUM`) integration with configurable slack (`0.5%`) and control limits (`4.0%`) catches slow, sub-threshold "ridge-camping" leaks across consecutive cycles—verifiable in one click via **`Replay Sequence`** and **`CUSUM Reset`**.
3. **Manifest-Grounded Blind-Spot Accounting (`computeCoverageTelemetry`):** Evaluates an explicit 7-zone sensor manifest (`Z1-FERMENTER-BAY` through `Z7-NORTH-EXHAUST`) for hardware signing (`hsmSigned`) and heartbeat freshness (`ageSec <= 120s`), refusing premature clean-bill closure (`closureBlocked: true`) whenever unobserved state space exceeds `25%`.
4. **Commit-Reveal & Asymmetric Slashing (`game_arena.js`):** Multi-agent L1 consensus sandbox (`BrowserCoherenceArena`) requiring salted SHA-256 move commitments (`Commit-Reveal Round`) before reveal. Deviations outside the coherence basin (`> 0.15`) halve the defector's trust weight (`W_i * 0.5`) and permanently sever repeat bad actors below `0.15` weight.
5. **Hard Hallucination Circuit Breaker (`D(t) ≤ 0.150` & `ToposGuard`):** Scores source grounding (`O`), structural fidelity (`E`), continuity (`H`), and constraint stability (`X`) into `C = O · E · H · X`. If unverified markers push `D(t) > 0.150` or hardware ADC rails clip, `ToposGuard` logs an obstruction (`OBS-*`) and blocks database persistence.
6. **Invariant-Bounded Runtime Self-Modification & Dual-Polarity Runes (`+1` / `-1` Merkstave):** Lumen adapts her operating thresholds, memory graph (`Othala ᛟ`), and pre-inference control directives dynamically at runtime without mutating static source files—governed by three strict tracking layers:
   * **Univalent Rule Transport (`ua(e)`):** Evaluates proposed runtime parameter updates against affine basin preservation (`Gebo ᚷ`), blocking illegal basin collapses with `OBS-RULE` entries in the Obstruction Ledger.
   * **Dual-Polarity Merkstave Detection (`+1` / `-1`):** Maps asymmetric vectors to explicit `-1` fault flags (`-ᚨ` semantic distortion, `-ᛉ` silo breach, `-ᚪ` schema drift, `-ᚬ` load breach) while locking the 13 symmetrical `invariant` runes (`Isa ᛁ`, `Tenebris ᛰ`, `Sigillum ᛪ`) against inversion.
   * **9-Point `Mannaz` & `Speculum` Self-Audit (`Run Diagnostics`):** Verifies invariant locks, tests live Merkstave spoof traps (`-ᚨ`), audits Almanac capsule integrity, and seals the diagnostic sweep with a `Web Crypto SHA-256` digest.

---

## Connected Workstation Ecosystem

Lumen acts as the central routing console and SHA-256 provenance verifier across five specialized satellite tools:

| Workstation / Plugin | Role in the Ecosystem | Core Capabilities |
| :--- | :--- | :--- |
| **Fource-MD Kernel** | Structured Markdown & Compression Engine | Progressive low-bandwidth compression and structured audit payloads (`Fource-MD Δ19`) with embedded SHA-256 digests verified inside Lumen's **Provenance Hub**. |
| **Hoshi Core** | Local/Cloud Hardware & Backend Bridge | Dual-mode bridge (`127.0.0.1:5001` local FastAPI/hardware server with cloud fallback) supplying live ADC/sensor telemetry (`Pulse HW` & `Physical Audit`) and SQLite persistence. |
| **Chronovisor** | Longitudinal Timeline & Historical Forensics | Time-indexed event reconstruction and causal lineage auditing for historical state transitions, document provenance, and chronological anomalies. |
| **HTE Resonance Observatory** | Harmonic & Eigenmode Stability Lab | Models coupled oscillator resonance, eigenmode locks (`H ≥ 0.85`), and stability margins (`μ_K`) under external perturbations. |
| **Aero-Diag** | Aerodynamic & Fluid-Flow Diagnostics | Boundary-layer, airflow differential (`ΔQ`), and pressure-plume diagnostics grounding physical dispersion and containment checks. |

---

## 10 Specialized Domain Workstations

| # | Mode | What It Does | Built-In Guardrails |
| :--- | :--- | :--- | :--- |
| **0** | **Steward (Router)** | Decomposes multi-domain problems and routes tasks across modes `1–9`. | Ranks priorities via `C = O · E · H · X`; prevents scope drift. |
| **1** | **Historical Forensics** | Evaluates historical/archival claims against physical and material constraints (`Chronovisor`). | Material facts override later texts; missing records tagged `[MISSING WITNESS — UNDERDETERMINED]`. |
| **2** | **Systems & CAD Engineer** | Audits mechanical tolerances (GD&T/BOM), physics coupling, and conservation balances. | Flags missing callouts; labels unbuilt designs `PROSPECTIVE // BENCH-PENDING`. |
| **3** | **Comparative Analyst** | Maps structural parallels across philosophical and textual traditions. | Labels interpretive parallels `[HERMENEUTIC SYNTHESIS]`. |
| **4** | **Bio & Pharmacognosy** | Cross-references molecular/genetic mechanisms against literature records. | Separates peer-reviewed studies from traditional records; never diagnoses or prescribes. |
| **5** | **Contract & Regulatory Auditor** | Audits commercial agreements and Federal → State → Municipal compliance hierarchies. | Never fabricates statute numbers or case law; flags gaps for human legal review. |
| **6** | **Design & Systems Architect** | Generates spatial, UI, acoustic, and structured system specifications. | Enforces strict internal consistency across design constraints. |
| **7** | **Economist & Strategist** | Models multi-party incentives, game-theoretic payoffs, and capital stacks. | Quantifies operational friction (`λ`) and resource bottlenecks. |
| **8** | **Technical Educator** | Turns complex math, engineering specs, or codebases into step-by-step operator guides. | Builds progressive mental models without sacrificing technical precision. |
| **9** | **Long-Form Monograph Engine** | Generates a 16-section outline and drafts 1,500+ word chapters with a Continuity Bible. | Tracks word/page count and exports directly to Markdown (`.md`). |

---

## Start Here: Research Desk

The live browser interface now opens with a simple Research Desk. The ten archetypes and existing engineering, verification, CAD, Veyra, manuscript, provenance, and workstation tools remain available under **All workstations, specialist tools and advanced controls**.

1. Enter an investigation name and its central question.
2. Choose **Garden Curator (Steward)** to coordinate the work, or select a specialist from the role selector.
3. Choose **Import research file** to load a text, Markdown, JSON, or CSV file directly from your device. You do not need to attach it to a ChatGPT conversation.
4. Choose **Ask Lumen to work**. Lumen selects keyword-matched excerpts from the imported source; the complete text is retained separately in the browser archive.
5. Choose **Save checkpoint** or **Download backup**. Use **New investigation** to preserve the current work and start another. A downloaded `.lumen.json` backup can be imported into Lumen on another device using the same import button.

**Important storage and model distinctions**

- Browser investigation checkpoints and imported source files are stored in this browser's IndexedDB. They are not yet a shared Hoshi/cloud archive and may not follow you to another device. Download backups for portability.
- Lumen uses Web Crypto when available and a dependency-free local SHA-256 implementation in offline contexts. A digest identifies bytes; it does not authenticate authorship or verify factual claims.
- New investigation backups include a SHA-256 digest for checkpoint corruption detection. This is not a digital signature or author authentication; imported sources are quarantined and reprocessed on restore.
- The browser sends bounded, relevant excerpts to the model; it does not place an arbitrarily large file into one prompt. The full source remains available locally for later excerpt selection.
- The OpenAI API key configured for GitHub Actions is used by background workflow runs. It is separate from the browser chat's provider settings. The six-hour heartbeat is periodic, not continuous.
- Browser model keys and GitHub fine-grained tokens are held in memory for the current tab session; legacy persistent copies are migrated into memory and removed from localStorage when possible. They must be re-entered after a page refresh.
- A SHA-256 digest identifies file bytes; it does not authenticate authorship, establish pre-import chain of custody, or verify factual claims. A document retrieved from a canonical repository path is still a retrieved source, not automatically a primary witness or verified claim.

For the full set of advanced controls, open **All workstations, specialist tools and advanced controls** below the Research Desk.

---

## Advanced Quickstart: Browser & Offline Local Stack

### Option A: Instant Browser Verification (Zero Installation)
1. Open **https://thefourceprinciples.github.io/Lumen/** (boots directly into `SPC Mode: ON`).
2. Click **`Replay Sequence`** to run a deterministic 4-step `1.8%` sub-threshold mass leak sequence (`1.30% -> 2.60% -> 3.90% -> 5.20%`) and verify the resulting `OBS-CUSUM-DRIFT` flag and `Batch Digest` SHA-256 hash.
3. Click **`Physical Audit`** to evaluate the 7-zone sensor manifest coverage (`28.57% dark` blind-spot check), or open **`Game Arena`** → **`Commit-Reveal Round`** to test salted SHA-256 move commitments and trust-weight slashing.
4. Click **`API Key`** in the top-right corner to connect a **Groq** (`gsk_...`) or **OpenRouter** (`sk-or-...`) key—or leave blank for the built-in keyless fallback engine.

### Option B: 100% Offline Local Stack (Ollama + Hoshi Hardware/SQLite)
1. **Local LLM (Ollama):** Start Ollama with browser origins enabled, then enter `ollama:llama3.2` in Lumen's **API Key** modal:
   `OLLAMA_ORIGINS="https://github.io,http://127.0.0.1:8000" ollama serve`
2. **Local Hardware & SQLite Bridge (`hoshi-engine`):** Run your local backend on port `5001` so **`Physical Audit`** and **`Pulse HW`** pull live sensor/ADC telemetry automatically:
   `HOSHI_WEB=1 python app_identity.py`

---

## Repository Structure & Automated Integrity CI

* `index.html` — 10-workstation HUD, SPC telemetry monitor, and 32-rune state inspector
* `app.js` — Core coherence engine (`C = O*E*H*X`), 3-pass pipelines, Web Crypto SHA-256 & outbox sync
* `lumen_addons.js` — `SPC Mode` toggle, CUSUM rolling drift detector, 7-zone coverage manifest & Provenance Hub
* `lumen_audit_engine.js` — Content-addressed JSON audit payload sealer and differential attribution calculus
* `game_arena.js` — Salted SHA-256 Commit-Reveal & asymmetric trust-weight slashing arena
* `topos_guard.js` — Boundary invariant monitor, Skorokhod obstruction ledger & circuit-breaker gates
* `avatar3d.js` — Three.js WebGL state visualizer
* `scripts/gatekeep_audit.py` & `tests/test_gatekeep_audit.py` — Automated DNS split-horizon, round-trip payload SHA-256, and asymmetric API filtering diagnostics (attested via GitHub Actions Sigstore provenance)
* `USER_GUIDE.md` — Detailed mathematical derivations, UI tour & Hoshi integration guide


## License & Copyright

**Lumen** (`Lumen-Core` / `thefourceprinciples/Lumen`) is unconditionally open-source under the **GNU Affero General Public License v3.0 (`AGPL-3.0`)**.  
Copyright © 2025–2026 Gage Michael Fry (`The Fource Principles`).

Anyone is free to inspect, run, fork, and host this software without permission or gatekeeping, provided all original copyright notices and `AGPL-3.0` copyleft terms remain intact so any modified or network-hosted derivatives stay open to the public.



## Bounded File Ingestion (2 GiB)

The backend exposes `POST /files/parse` for raw-body uploads. Supply the original filename in the `X-Filename` header and send the file bytes as the request body (not a multipart form). The endpoint streams the body to temporary disk, enforces a 2 GiB upload ceiling, computes SHA-256, and parses ZIP, PDF, DOCX, TXT, Markdown, CSV, JSON, and XML.

ZIP extraction rejects traversal paths, symbolic links, encrypted entries, excessive entry counts, oversized members, and excessive expansion. Expanded archive data is capped at 4 GiB. PDF, DOCX, JSON, and XML parsing is capped at 512 MiB per document; individual ZIP members are capped at 1 GiB. The returned text preview is capped at 100,000 characters.

This is an untrusted-input parsing facility, not an evidence verifier or archive publisher. Results are temporary; `persisted` is always false and `trust_status` remains `UNTRUSTED_INPUT_PENDING_REVIEW`. A 2 GiB application limit does not override hosting-provider, proxy, browser, or available-disk limits.

The endpoint is local-only by default. For non-loopback deployments, set `LUMEN_INGEST_TOKEN` and send `Authorization: Bearer <token>`; do not expose an unauthenticated 2 GiB upload route. Cross-origin clients must send the `X-Filename` and `Authorization` headers.

Peak temporary disk use can approach the 2 GiB source plus the 4 GiB ZIP expansion allowance. Ensure the service has sufficient temporary storage. Nested ZIP archives are reported but are not recursively extracted; PDF text extraction does not perform OCR.


### Local Knowledge Search

The Research Desk includes exact, read-only search across local investigations, imported sources, Almanac entries, manuscripts, and indexed documents. Search runs in the browser only; it does not send archive content to a model or network service. Results preserve review/quarantine labels and are not claims of factual verification.


### Lumen destinations

The destination strip provides five clear entry points while retaining the original observatory as the home environment: Observatory, Knowledge, Research, Workbench, and Governance. These are navigation destinations, not new archetypes or replacement workstations. Existing panels and all ten archetypes remain available.


### Browser end-to-end tests

The browser smoke suite runs the actual Lumen frontend in Chromium with external services blocked. It verifies observatory startup, all ten archetypes, local archive search and quarantine rendering, investigation reopening, destination navigation, and the narrow-screen navigation strip.

Run locally with Node.js 22 or newer:

```bash
npm install --no-save --no-package-lock @playwright/test@1.66.1
npx playwright install chromium
npx playwright test --config=playwright.config.mjs
```
