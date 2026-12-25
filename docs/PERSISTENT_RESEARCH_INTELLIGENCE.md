# Persistent Research Intelligence — Phase 1

## Purpose

Give Lumen a model-provider boundary and read-only awareness of the GitHub
repository that contains her own implementation. This is the first foundation
for a persistent research collaborator; it is not yet autonomous self-modification.

## Phase 1 capabilities

- Select an OpenAI Responses API or existing Gemini cognitive provider.
- Keep provider credentials in the server/runner environment, never in browser code
  or repository files.
- Read bounded repository metadata, the default-branch file tree, open pull requests,
  and a small allowlist of key source and governance files.
- Include that snapshot in the existing bounded cognitive cycle.
- Preserve the deterministic kernel, regulator, Topos audit, and append-only ledger.
- Fail closed to the deterministic fallback if the configured model fails.
- Treat repository content as untrusted input. The model can analyze and propose;
  this phase has no GitHub write operations.

## Configuration

GitHub Actions provides GITHUB_REPOSITORY and a short-lived GITHUB_TOKEN.
The heartbeat workflow requests only contents: read and pull-requests: read.

To use OpenAI, add OPENAI_API_KEY as a repository Actions secret. Optionally set
the repository Actions variable LUMEN_OPENAI_MODEL to an API model available to
the account. The default is gpt-6.3-astra. Set LUMEN_MODEL_PROVIDER to openai,
gemini, or none; auto prefers OpenAI when its key exists, then Gemini.
OpenAI API usage is billed separately from ChatGPT.

The OpenAI provider uses the Responses API. The model name is configurable because
API model availability is determined by the API account and may differ from the
model selected in ChatGPT.

## Execution and persistence boundaries

The existing GitHub Actions heartbeat runs on its existing six-hour schedule and
can also be manually dispatched. This is periodic execution, not an always-on
process or a guarantee of uninterrupted availability.

The SQLite ledger created on a hosted Actions runner is ephemeral unless the
existing Turso database secrets are configured. Durable cross-run continuity
therefore requires the configured Turso connection or a later persistent worker.
Workflow artifacts are not treated as the permanent research archive.

## Next phases

1. Phase 1 (this change): OpenAI/Gemini provider selection and read-only repository context.
2. Phase 2: Schema-validated GitHub tool proposals and human-approved branch,
   commit, and pull-request actions. No direct writes to main.
3. Phase 3: Resumable investigation plans, durable checkpoints, budget limits,
   and controlled recurring research cycles.
4. Phase 4: Broader instruments and multi-model critique, with provenance and
   evidence quality tracked separately from model confidence.

No phase may silently expand the research charter, change its own permissions,
or bypass human review for merging code or changing governance.
