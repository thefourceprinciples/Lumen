# Lumen — Deterministic AI Governance & Multi-Domain Research Workstation

## Live Demo & What This Does

* **Live Browser Console (No Install Required):** [https://thefourceprinciples.github.io/Lumen/]
* **What It Does:** A deterministic AI verification workstation and audit gate. Paste a SHA-256 audit payload from [https://thefourceprinciples.github.io/fource-md-kernel/] or [https://thefourceprinciples.github.io/Chronovisor/] into **2. Systems & CAD Engineer** or **1. Historical Forensics** to cross-check tolerances, flag calculation mismatches, and generate a formal **Hold / Release** disposition.
* **Full Technical & Operator Manual:** [USER_GUIDE.md](USER_GUIDE.md) | **Backend Engine:** [https://thefourceprinciples.github.io/hoshi-engine/hoshi/index.html]

> **AI & Agent Discovery:** [`llms.txt`](https://github.io) · [A2A `agent-card.json`](https://github.io) · [`governance.json`](https://github.io) · [MCP Server (`rune-forge`)](https://github.com)

**Lumen** is a zero-dependency, browser-based **AI verification workstation and local knowledge manager**. Instead of trusting a language model's raw text output, Lumen wraps local and cloud LLMs (Ollama, Groq, OpenRouter) inside a deterministic rule engine that **scores source grounding, blocks unverified claims from saving to your database, hashes every ingested document with SHA-256, and structures complex research into multi-stage audits**.

**Formal runtime mathematics:** [Fource-A Coherence Mathematics: MATH 240-540](docs/FOURCE_MATH_SPEC.md)

---

## Why Use Lumen Instead of a Standard Chatbot?

Standard AI chat interfaces have three well-known engineering flaws:
1. **Silent Hallucinations:** They invent citations, numbers, or missing facts and blend them seamlessly with real data.
2. **Memory Pollution:** Casual brainstorming and verified research sit in the same flat chat history, gradually degrading accuracy.
3. **No Audit Trail:** There is no cryptographic record of which source file produced a conclusion or whether a claim passed verification.

**Lumen solves these with concrete software guardrails:**
* **Hard Hallucination Circuit Breaker (`D(t) ≤ 0.150`):** Every response is scored for source grounding (`O`), structural fidelity (`E`), continuity (`H`), and constraint stability (`X`), producing a composite score `C = O · E · H · X` and an entropy/risk score `D(t)`. If unverified or speculative markers push `D(t) > 0.150`, Lumen **automatically blocks the output from being saved** to your permanent database.
* **Cryptographic Provenance (`SHA-256`):** Any `.txt`, `.md`, `.json`, or `.csv` file you attach is hashed in-browser via Web Crypto (`SHA-256`), locking source integrity to `1.00` and stamping every exported report and database entry with its checksum.
* **Strict Sandbox vs. Archive Isolation:** **Sandbox Mode** (`Porch Mode` / `Drift`) lets you brainstorm freely with database writes disabled. **Workstation Mode** enforces strict citation rules and saves verified records to **The Farmer's Almanac** (local browser storage + optional local SQLite via `hoshi-engine`).
* **32-State Symbolic Telemetry (`Lumen-Hoshi-CUC-32`):** Instead of cluttering the UI with verbose debug logs, Lumen compresses system state transitions into a 3-glyph status code (e.g., `ᛢ → ᛥ → ᛪ` = *Diff Isolated → Root-Verified → SHA-256 Sealed*; `ᛰ → ᚺ → ᛁ` = *Risk Threshold Tripped → Reset → Locked*), backed by an interactive vector stamp generator.

```text
+-----------------------------------------------------------------------------------+

|                        LUMEN WORKSTATION (Browser Front-End)                      |
|  [Sandbox Brainstorming]   <--->   [10 Domain Workstations & 3-Stage Pipelines]   |
|         (No Writes)                                      |                        |
|                                              (5-Line Executive Summary + SHA-256) |
|                                                          v                        |
|  [Companion Engineering Tools & State Inspector] <---> [Local Knowledge Registry] |
+----------------------------------------------------------|------------------------+
                                                           | REST / JSON (Port 5001)
                                                           v
+-----------------------------------------------------------------------------------+

|                     HOSHI ENGINE (Python + Flask + SQLite Backend)                |
|  [Entropy Gate]  --->  [State Router]  --->  [SQLite Persistence & CI Harvesters] |
+-----------------------------------------------------------------------------------+
```
---

## 10 Specialized Domain Workstations

Rather than using one generic system prompt for everything, Lumen switches prompts, reference documents, and 3-stage analysis pipelines across **10 domain-specific modes**:

| # | Mode | What It Does | Built-In Guardrails |
| :--- | :--- | :--- | :--- |
| **0** | **Steward (Router)** | Breaks complex, multi-domain problems into concrete tasks and routes them across modes `1–9`. | Ranks priorities via `C = O · E · H · X`; prevents scope drift. |
| **1** | **Historical Forensics** | Evaluates historical/archival claims against physical, geographic, and material constraints (`Chronovisor`). | Physical/material facts override later texts; missing records must be tagged `[MISSING WITNESS — UNDERDETERMINED]`. |
| **2** | **Systems & CAD Engineer** | Audits mechanical tolerances (GD&T/BOM), physics coupling, and environmental transport models. | Flags missing drawing callouts; labels unbuilt designs `PROSPECTIVE // BENCH-PENDING`. |
| **3** | **Comparative Analyst** | Maps structural parallels across philosophical and textual traditions. | Explicitly labels interpretive parallels `[HERMENEUTIC SYNTHESIS]` so they are never confused with physical proof. |
| **4** | **Bio & Pharmacognosy** | Cross-references molecular/genetic mechanisms against PubMed literature and ethnobotanical records. | Separates peer-reviewed studies from traditional records; never diagnoses or prescribes dosages. |
| **5** | **Contract & Regulatory Auditor** | Audits commercial agreements and Federal → State → Municipal compliance hierarchies. | Never fabricates statute numbers or case law; flags missing local codes for human legal review. |
| **6** | **Design & Systems Architect** | Generates spatial, UI, acoustic, and structured worldbuilding specifications. | Enforces strict internal consistency across design constraints. |
| **7** | **Economist & Strategist** | Models multi-party incentives, operational triage, and public/private capital stacks (EPA, State, TIF). | Quantifies operational friction ($\lambda$) and resource bottlenecks. |
| **8** | **Technical Educator** | Turns complex math, engineering specs, or codebases into step-by-step operator guides. | Builds progressive mental models without oversimplifying technical accuracy. |
| **9** | **Long-Form Monograph Engine** | Generates a 16-section book outline and drafts 1,500+ word chapters sequentially with a running Continuity Bible. | Tracks word/page count and exports directly to Markdown (`.md`). |

**One-Click Multi-Agent Workflows (Available in Mode `0`):**
* **CAD & Shop Audit:** `Systems Engineer (2) → Technical Educator (8)` (Audits tolerances, then writes the shop-floor operator guide).
* **Brownfield Remediation Stack:** `Steward (0) → Forensics (1) → Regulatory Auditor (5) → Engineer (2) → Economist (7)` (End-to-end site history, environmental liability, plume physics, and TIF/EPA funding).
* **Primary Source Forensics:** `Historical Forensics (1) → Comparative Analyst (3)`

---

## Quickstart: Running Lumen

### Option A: Instant Browser Use (Zero Installation)
1. Open **(https://thefourceprinciples.github.io/Lumen/)**.
2. Click **API Key** in the top-right corner and enter a **Groq** (`gsk_...`) or **OpenRouter** (`sk-or-...`) key—or leave it blank to use the built-in keyless fallback engine.
3. Click **Demo Ops Audit** to load a sample commercial vendor contract, then click **Run Jurisprudence Audit (3-Pass)** to see a live multi-stage risk audit and generate a 5-line **CAS Executive Field Card**.

### Option B: 100% Offline Local Stack (Ollama + SQLite)
1. **Local LLM (Ollama):** Start Ollama with browser access enabled:
   ```bash
   OLLAMA_ORIGINS="https://github.io" ollama serve
   ```
   In Lumen, click **API Key** and enter `ollama:llama3.2` (or any local model).
2. **Local SQLite Database (`hoshi-engine`):** In your `hoshi-engine` folder, run:
   ```bash
   HOSHI_WEB=1 python app_identity.py
   ```
   Lumen automatically syncs saved records, memory fragments, and SHA-256 seals to `http://127.0.0.1:5001`.
---

## Strict Anti-Hallucination & Citation Integrity Rules

Lumen enforces three non-negotiable data integrity locks across its research modes:

1. **Zero Synthetic Text Invention:** Lumen will never invent, reconstruct, or paraphrase missing pages, lost records, or unattested quotes as factual prose. Any gap lacking a primary source must be logged verbatim as `[MISSING WITNESS — UNDERDETERMINED]`.
2. **Zero Fabricated Citations:** Lumen is prohibited from generating `chapter:verse` numbers, folio coordinates, or statute citations unless those exact coordinates exist in your attached file or verified `docs/` canon. Unanchored references from model memory must be tagged `[PARALLEL: Work Title — Episode]`.
3. **Automated Quarantine Gate:** Every attached file is hashed with `SHA-256` (`O = 1.00`). Any generated output whose unverified-claim score pushes `D(t) > 0.150` is automatically quarantined and blocked from database storage.

---

## Repository Structure

```text
Lumen/
├── index.html          # Main 10-workstation UI, state monitor & interactive glyph forge
├── app.js              # Scoring engine (C = O*E*H*X), 3-pass pipelines, SHA-256 & Hoshi API sync
├── avatar3d.js         # Three.js WebGL status visualizer (10 mode rigs & 32-node state ring)
├── porch.jpg           # Background image for Sandbox / Porch Mode
├── docs/               # Verified reference documents, 32-state JSON schema & exported reports
├── USER_GUIDE.md       # Detailed mathematical derivations, UI tour & Hoshi integration guide
└── README.md           # Project overview, quickstart & data integrity specification
```

## License & Copyright
**Lumen** (`Lumen-Core` / `thefourceprinciples/Lumen`) is licensed under the **GNU Affero General Public License v3.0 (`AGPL-3.0`)**.  
Copyright © 2025–2026 Gage Michael Fry (`The Fource Principles`). All rights reserved.

* **Open-Source Copyleft (`AGPL-3.0`):** Anyone may inspect, run, or fork this public repository under `AGPL-3.0` terms, provided all original copyright notices, author attributions, and license terms remain intact, and any modified or network-hosted derivatives are released under `AGPL-3.0`.
* **Commercial & Private Deployments:** For private enterprise builds, custom offline Knowledge Operating System (KOS) integrations, or bespoke verification workflows without `AGPL-3.0` disclosure requirements, contact **Gage Fry** (`The Fource Principles`) for commercial licensing.
