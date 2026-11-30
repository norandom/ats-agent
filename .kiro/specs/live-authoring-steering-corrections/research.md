# Research & Design Decisions

## Summary
- **Feature**: `live-authoring-steering-corrections`
- **Discovery Scope**: Simple Addition (steering text only; quick pattern check in main context, no sub-agents, no external research)
- **Key Findings**:
  - The retained live driver `tests/wordcraft-document-session/live-acceptance.cjs` rejects any fixture without `fictional: true` (line 30). It cannot author candidate documents. Candidate documents reach the live bridge only through the host-operated skill flow in `skills/targeted-cv/references/document-session.md`.
  - The local Kiro skills (`.agents/skills/kiro-*`, untracked local support) hardcode the core steering set as `product.md`, `tech.md`, `structure.md`. The only tracked discovery seam for new steering files is the `AGENTS.md` defaults list (line 78).
  - `tech.md` already holds the live flow, the driver mechanics and the headless regression-only statement (line 47). Routing and verification fit as one new subsection between them. No other steering file needs to change.

## Research Log

### Live path inventory
- **Context**: Human requirements review (2026-11-30) asked which paths count as live authoring.
- **Sources Consulted**: `tech.md` lines 20-49; `live-acceptance.cjs` line 30; `document-session.md` step 3 (line 9); handover replay description.
- **Findings**:
  - `live-acceptance.cjs --read` and `--full` operate on fictional fixtures only.
  - `document-session.md` step 3 discovers the desktop connection, raises the visible window and selects documents through MCP. This is the live path for candidate content.
  - `tests/fantasy-cv/build-demo.cjs` builds a headless plan. Piping its `mcp-plan.json` through the live bridge was the path used in the failed 2026-11-06 run. The user excluded it as a sanctioned live path.
- **Implications**: Requirement 2.1 was amended to give two routes: driver for fictional demo or acceptance content, skill flow for candidate content. Requirements 2.3 and 4.3 exclude the replay.

### Steering discovery seam
- **Context**: Requirement 5 needs every session to load the new rule.
- **Sources Consulted**: `AGENTS.md` line 78; core-steering lists in seven local `kiro-*` SKILL.md files.
- **Findings**: The local skills name only the three core files and load extra steering "only when directly relevant". `AGENTS.md` is auto-loaded as project instructions by Codex and Claude Code.
- **Implications**: The `AGENTS.md` defaults list is the correct and sufficient tracked seam. Editing the untracked local skills stays out of boundary.

### Residual unknowns
- `outputs/live-gen.cjs` no longer exists locally (verified 2026-11-30). This unknown is resolved.
- The cause of the empty visible document in the 2026-11-06 run stays unverified. It belongs to the separately scheduled G5 operational work.

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-----------|---------------------|-------|
| One new rule file plus a `tech.md` subsection plus an index line | Behavioral rules in `implementation-first.md`; live routing and verification next to the live flow in `tech.md`; `AGENTS.md` index only | Each rule sits next to the facts it governs; no duplication | Two files to keep consistent | Selected; matches the arbiter split recorded in the handover |
| Everything in `tech.md` | Put all rules in the technology steering | One file | `tech.md` would mix stack facts with agent conduct rules | Rejected |
| Everything in `execution-mode.md` | Extend the existing conduct file | Already in the session discipline | Violates Requirement 1.4 and that file's scope clause | Rejected |

## Design Decisions

### Decision: Two live routes, one sanctioned driver
- **Context**: Requirement 2.1 (amended) and the fixture constraint in `live-acceptance.cjs`.
- **Alternatives Considered**:
  1. Driver only. This fails for candidate documents because the driver rejects non-fictional fixtures.
  2. Driver for fictional content plus the skill flow for candidate content.
- **Selected Approach**: Option 2. The routing rule names both routes and states that the headless replay is neither.
- **Rationale**: It matches the user's review decision and the verified driver constraint.
- **Trade-offs**: Agents must classify the request first (fictional demo or acceptance versus candidate). The rule makes that the first routing step.
- **Follow-up**: Implementation re-checks `tech.md` command lines and the driver path before editing.

### Decision: Read-back is the success criterion
- **Context**: Requirement 3.1 (amended).
- **Selected Approach**: Success requires `get_text` (or equivalent MCP read-back) of the live document plus confirmation that the saved file exists and contains the expected content. Receipts and response counts are supporting evidence only.
- **Rationale**: The 2026-11-06 failure reported success from response counts while the visible document was empty.

### Decision: No verification scripts
- **Context**: Requirement 1.2 forbids new scripts unless the user explicitly asks for code.
- **Selected Approach**: Implementation is verified by reading the changed files, native search (`rg`), `git diff` and the existing privacy check. No new test or lint script.
- **Trade-offs**: Verification is review-based rather than automated. This is acceptable for a few dozen lines of steering prose.

### Synthesis outcomes
- **Generalization**: Requirements 1 and 4 are two forms of one rule: answer functionality requests with the documented implementation, never with substitute or test code. They form one file with two sections.
- **Build vs. adopt**: Adopt the existing steering structure and `AGENTS.md` index. Nothing to build.
- **Simplification**: No pointer edits in `product.md` or `structure.md` (their statements already hold and are cross-referenced). No changes to the local `kiro-*` skills.

## Risks & Mitigations
- A session loads only the three core steering files (for example through a local `kiro-*` skill) and misses `implementation-first.md`. Mitigation: the `AGENTS.md` defaults list; local skill edits are noted as a possible follow-up outside this spec.
- `tech.md` command lines drift before implementation. Mitigation: implementation re-reads the live-authoring section and edits relative to the current text.
- Steering prose is ignored in practice. Mitigation: the rules are short, imperative and placed where agents look for the live flow. Behavioral confirmation comes from the separately scheduled G5 live run.

## References
- `.kiro/steering/tech.md`: live flow, driver mechanics, headless regression-only statement
- `.kiro/steering/execution-mode.md`: foreground rule and scope clause (unchanged)
- `skills/targeted-cv/references/document-session.md`: host-operated live session flow
- `tests/wordcraft-document-session/live-acceptance.cjs`: retained live driver (fictional fixtures only)
