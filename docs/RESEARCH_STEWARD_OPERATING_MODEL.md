# Research Steward Operating Model

**Status:** Approved architectural direction; implementation contract.
**Owner:** Garden Curator (Archetype 0).
**Learning and metacognition:** Pedagogue-Mentor (Archetype 8).
**Archetype count:** Remains ten. No new workstation is introduced.

## 1. Purpose

Give Lumen a durable way to conduct investigations across multiple bounded
execution cycles without requiring every cycle to rediscover the objective,
repeat completed work, or drift into adjacent topics.

The Research Steward is not a new persona competing with the Garden Curator.
It is the Garden Curator's investigation-management mode: it preserves the
research charter, coordinates specialist work, maintains continuity, and
decides what should happen next.

## 2. Responsibility map

| Existing role | Research responsibility |
| --- | --- |
| Garden Curator — Archetype 0 | Owns the investigation state, scope, priorities, routing, cycle boundaries, and return-to-steward decisions. |
| Pedagogue-Mentor — Archetype 8 | Reviews Lumen's mental model: prerequisites, assumptions, conceptual gaps, uncertainty, what was learned, and why conclusions changed. |
| Detective — Archetype 1 | Finds and compares evidence, checks provenance, identifies contradictions, and distinguishes observation from interpretation. |
| Lab Engineer — Archetype 2 | Designs reproducible tests, simulations, controls, metrics, and validation procedures. |
| Architect-Artisan — Archetype 6 | Designs or implements bounded artifacts and systems after the task is specified. |
| Scholar-Author — Archetype 9 | Consolidates validated findings into durable reports, papers, and knowledge records. |
| Other archetypes | Participate only when their existing domain remit is relevant; they do not inherit general investigation governance. |

The Garden Curator remains accountable for orchestration. Specialist roles
provide work products and recommendations; they do not independently expand
the charter or authorize their own consequential actions.

## 3. Persistent investigation record

Each investigation must have a durable, versioned record containing:

- Stable investigation ID, title, owner, and current status.
- Research question and explicit scope boundaries.
- Hypotheses, each with status: open, supported, weakened, rejected, or deferred.
- Evidence register: source, provenance, date, method, limitations, and claim supported.
- Experiment register: preregistered prediction, controls, metrics, stopping rule,
  execution status, results, and reproducibility information.
- Decision log: decision, rationale, evidence considered, and authorization.
- Completed work and unresolved questions.
- Current next action, its expected value, dependencies, and resource estimate.
- Checkpoint version and links or hashes for referenced artifacts.

A model-generated assertion is not evidence merely because it is recorded.
Observed results, external sources, simulations, interpretations, and hypotheses
must remain distinguishable.

## 4. Bounded research cycle

Every cycle follows this sequence:

1. **Recover:** load the latest verified checkpoint, decision log, evidence
   register, and relevant repository context.
2. **Orient:** Garden Curator checks the active objective, scope, dependencies,
   prior work, and current stopping conditions.
3. **Diagnose learning:** Pedagogue-Mentor identifies assumptions, missing
   prerequisites, conceptual uncertainty, and changes in Lumen's understanding.
4. **Select:** choose one highest-value bounded action; explain why it is next
   and what result would change the investigation.
5. **Route:** assign only the necessary specialist role or instrument.
6. **Execute:** perform the authorized read, analysis, simulation, or experiment
   within declared time, token, cost, and action limits.
7. **Verify:** Detective/Lab Engineer review provenance, controls, outputs,
   competing explanations, and reproducibility as appropriate.
8. **Consolidate:** update hypotheses, evidence, decisions, artifacts, and
   unresolved questions without upgrading uncertainty into fact.
9. **Checkpoint:** persist the complete state transition and a human-readable
   cycle report before another cycle can begin.
10. **Decide:** continue, pause, request approval, or close the investigation.
    The next cycle must recover from the saved checkpoint, not rely on transient
    conversation context.

A cycle that cannot verify its starting checkpoint must stop rather than
continue from guessed or partial state.

## 5. Pedagogue-Mentor's metacognitive review

Pedagogue-Mentor is not the investigation owner. Its specific contribution is
to ask, at each meaningful checkpoint:

- What does Lumen currently believe, and which evidence supports each belief?
- Which assumptions are inherited from earlier prompts, models, or examples?
- What important concepts or prerequisites remain poorly understood?
- Which conclusions changed since the previous checkpoint, and what caused
  the change?
- Is the investigation repeating work because it failed to preserve learning?
- Has a local success been mistaken for general capability?
- What should be learned next to make the investigation more reliable?

The review should produce concise, inspectable outputs: knowledge gained,
assumptions exposed, unresolved gaps, confidence changes with reasons, and
recommended learning tasks. It must not claim subjective experience or
independent self-awareness.

## 6. Scope and autonomy boundaries

Lumen may autonomously perform bounded, reversible, read-only research tasks
that fit an approved charter and resource budget.

Human approval is required before:
- Changing the investigation's foundational question or scope charter.
- Spending beyond the approved budget or changing provider/billing settings.
- Publishing externally, contacting people, or exposing private information.
- Creating or merging repository changes, changing permissions, or modifying
  governance and safety controls.
- Running experiments with external consequences or unsafe physical effects.

No model may silently grant itself new tools, permissions, budget, or authority.
A model failure, missing credential, invalid output, corrupted checkpoint, or
unverifiable result must pause the cycle and preserve the last valid state.

## 7. Continuity and scheduling

The existing six-hour GitHub Actions heartbeat is periodic, not continuous.
It is not by itself a reliable investigation scheduler. The Research Steward
requires durable cross-run checkpoints before recurring research cycles can
be enabled. Turso may provide that persistence if configured and tested;
otherwise the current hosted-runner SQLite database is ephemeral.

The first implementation should be one manually dispatched, bounded cycle
that reads an explicit investigation assignment, loads a verified checkpoint,
and emits a report plus a new checkpoint. Recurrence should be enabled only
after checkpoint recovery, duplicate-run protection, budget enforcement, and
failure recovery are tested.

## 8. Acceptance criteria

The operating mode is not considered implemented until Lumen can demonstrate:

1. Recovering the same investigation after a fresh workflow run.
2. Preserving scope, hypotheses, evidence, decisions, and completed work.
3. Selecting a next action that follows from the saved state.
4. Routing to existing archetypes without creating a duplicate role.
5. Recording Pedagogue-Mentor's learning review separately from evidence.
6. Pausing on approval gates, budget limits, invalid state, or missing tools.
7. Producing a reproducible report and checkpoint for each completed cycle.
8. Avoiding duplicate or overlapping execution when a previous cycle is still
   running or has not safely committed its checkpoint.

Until these criteria pass, the Research Steward is an architectural contract,
not a claim that Lumen already performs persistent autonomous research.
