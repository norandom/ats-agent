# Design Document

## Overview

**Purpose**: This feature gives development agents explicit steering for live WordCraft document requests. They run the existing implementation instead of writing substitute code, route document requests to the visible live session, and claim success only after reading back the live document.

**Users**: Agents working in this repository (Codex, Claude Code, opencode), and the user who watches live authoring and reviews their reports.

**Impact**: Adds one steering rule file, one subsection in the `tech.md` live-authoring section, and two entries in the `AGENTS.md` steering defaults. No code, schema, skill or test asset changes.

### Goals
- Make "run the documented implementation; do not write substitute code" a standing rule with a single explicit-request exception.
- Make the live route for every document request unambiguous: the composed plan route for candidate documents, the live driver for fictional acceptance runs (amended 2026-12-07).
- Make live-document read-back and saved-file confirmation a precondition for reporting success.
- Ensure every session loads the new rule through the steering index.

### Non-Goals
- Diagnosing or rerunning the unfinished 2026-11-06 live run (G5). The user schedules that separately.
- Changing `execution-mode.md`, `product.md`, `structure.md`, any driver, test, skill reference or schema.
- Editing the untracked local `kiro-*` skills or deleting untracked session artifacts.
- Automated enforcement (hooks, linters or verification scripts).

## Boundary Commitments

### This Spec Owns
- `.kiro/steering/implementation-first.md`: the implementation-first rule and the test-asset boundary (Requirements 1.1-1.3, 4.1-4.3).
- A new "Routing and verification" subsection inside the `tech.md` "Live WordCraft authoring" section (Requirements 2.1-2.3, 3.1-3.4).
- The steering-defaults line in `AGENTS.md` (Requirements 5.1-5.2).

### Out of Boundary
- `.kiro/steering/execution-mode.md` stays byte-for-byte unchanged (Requirement 1.4).
- Existing `tech.md` text outside the new subsection, apart from the `Updated:` date line. That includes the live flow commands, driver mechanics and the headless-demo paragraph.
- `product.md` and `structure.md` statements on live authoring and test drivers. They are cross-referenced, not restated or edited.
- G5 operational remediation, driver changes, skill-flow changes and local `.agents/` skill files.

### Allowed Dependencies
- Reads only: `tech.md` live flow and headless-demo paragraph; `skills/targeted-cv/references/document-session.md`; `tests/wordcraft-document-session/live-acceptance.cjs` (path and fictional-only fixture constraint); `tests/privacy/check-repository.cjs` (named as the exempt mandatory check).
- The new rule file may reference `tech.md`, `product.md`, `structure.md`, `execution-mode.md` and `privacy.md` by name. It must not restate their rules.

### Revalidation Triggers
- The live driver moves, is renamed or gains non-fictional content support.
- `document-session.md` changes how the host connects to or selects the live document.
- A new sanctioned live path is added, or the headless demo is reclassified.
- The privacy check command changes.
- The local Kiro skills' core-steering lists or the `AGENTS.md` structure change.

## Architecture

### Existing Architecture Analysis
- Steering lives in `.kiro/steering/`. Each file owns one concern: product, technology, structure, privacy, execution mode and roadmap.
- `tech.md` "Live WordCraft authoring" (lines 20-49) documents the live flow, the driver commands and mechanics, and a headless regression-only paragraph. It contains no routing imperative and no verification duty.
- `AGENTS.md` line 78 lists the default steering set. The local Kiro skills load only `product.md`, `tech.md` and `structure.md` by default.

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    AGENTS[AGENTS.md defaults list] --> IF[implementation-first.md]
    AGENTS --> EM[execution-mode.md unchanged]
    AGENTS --> TECH[tech.md]
    TECH --> LIVE[Live WordCraft authoring]
    LIVE --> FLOW[Live flow existing]
    LIVE --> RV[Routing and verification new]
    LIVE --> HD[Headless demo existing]
    IF -->|names sanctioned paths in| RV
    RV -->|fictional content| DRV[live-acceptance.cjs]
    RV -->|candidate content| SKF[compile-composition.cjs then wordcraft-mcp.cjs --connect]
    RV -.->|cross-reference, excluded| HD
```

**Architecture Integration**:
- Selected pattern: rules sit next to the facts they govern. Conduct rules go in a dedicated steering file; live routing and verification go next to the live flow; the index only points to files.
- Existing patterns preserved: one concern per steering file; cross-reference instead of restating; `execution-mode.md` scope clause.
- New components rationale: `implementation-first.md` is needed because no existing file owns the "run, don't write" rule and `execution-mode.md` is explicitly scoped to where work runs.

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Steering | Markdown in `.kiro/steering/` | Rule text | English, per `spec.json.language` |
| Index | `AGENTS.md` | Steering discovery | Index entries only |
| Verification | `rg`, `git diff`, `node tests/privacy/check-repository.cjs` | Review evidence | Existing tools only; no new scripts |

## File Structure Plan

### Directory Structure
```
.kiro/steering/
└── implementation-first.md   # NEW: run the documented implementation; test assets are not answers
```

### Modified Files
- `.kiro/steering/tech.md`: insert the "Routing and verification" subsection after the CLI/PATH note (current line 43) and before "### Headless demo". Update the `Updated:` date. No other line changes.
- `AGENTS.md`: change the `Default files:` line (current line 78) to list `product.md`, `tech.md`, `structure.md`, `implementation-first.md`, `execution-mode.md`. No rule text.

## System Flows

Document-request routing and reporting, as the steering text prescribes it:

```mermaid
flowchart TD
    REQ[User asks for a document] --> CLS{Content kind}
    CLS -->|fictional demo or acceptance| DRV[Run live-acceptance.cjs per tech.md]
    CLS -->|candidate content| SKF[Compose with compile-composition.cjs, play live with wordcraft-mcp.cjs --connect]
    CLS -->|user explicitly asks for headless| HL[Headless generation, reported as headless]
    DRV --> MISS{Flow missing or broken}
    SKF --> MISS
    MISS -->|yes| ASK[Say so plainly and ask the user; no substitute code]
    MISS -->|no| RB[Read back live document text]
    RB --> SAVED[Confirm saved file exists with expected content]
    SAVED --> OK{Both confirmed}
    OK -->|yes| SUCC[Report success with read-back evidence]
    OK -->|no| PART[Report partial or failed execution]
    SUCC --> CON{User observation contradicts}
    CON -->|yes| DIAG[User's observation is authoritative; report the contradiction; diagnose from actual logs]
```

The fictional demo data and the headless player mode appear in no branch for document requests. That is deliberate (Requirement 2.3, amended 2026-12-07). The host-MCP skill flow replaces the candidate branch only when the host has a WordCraft MCP server registered.

## Requirements Traceability

| Requirement | Summary | Components | Flows |
|-------------|---------|------------|-------|
| 1.1 | Fulfil requests by running the documented implementation | IF §Rule | Routing |
| 1.2 | No scripts, inline fragments or test-driver archaeology; only exception is an explicit request for code; no purpose list | IF §Rule | n/a |
| 1.3 | Flow missing or broken: say so and ask | IF §Rule | Missing/broken branch |
| 1.4 | `execution-mode.md` unchanged | Boundary; Testing check T1 | n/a |
| 2.1 | Route to live bridge: driver for fictional, composed plan played live for candidate | TECH-RV §Routing | Content-kind branch |
| 2.2 | No headless substitute unless explicitly requested; cross-reference | TECH-RV §Routing | Headless branch |
| 2.3 | Demo data and headless mode are regression only; composed plans play through the live mode | TECH-RV §Routing | Candidate branch |
| 3.1 | Mandatory live read-back; receipt is supporting only | TECH-RV §Verification | Read-back step |
| 3.2 | Saved artifact exists with expected content | TECH-RV §Verification | Saved step |
| 3.3 | No response-count success; unverified means partial or failed | TECH-RV §Verification | Partial branch |
| 3.4 | Contradiction: report, user authoritative, diagnose logs; no threshold | TECH-RV §Verification | Contradiction branch |
| 4.1 | Test suites and drivers are not answers | IF §Test assets | n/a |
| 4.2 | Privacy check and implementation-phase tests exempt | IF §Test assets | n/a |
| 4.3 | Fantasy dataset is demo content; sanctioned scripts named; headless mode stays regression | IF §Test assets | n/a |
| 5.1 | Defaults list includes both files | AGENTS-IDX | n/a |
| 5.2 | Index without restating rules | AGENTS-IDX | n/a |

## Components and Interfaces

| Component | Layer | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|-------|--------|--------------|------------------|-----------|
| IF (`implementation-first.md`) | Steering | Implementation-first conduct and test-asset boundary | 1.1-1.3, 4.1-4.3 | TECH-RV (P0, names sanctioned paths) | Content outline |
| TECH-RV (`tech.md` subsection) | Steering | Live routing and verification duty | 2.1-2.3, 3.1-3.4 | live flow and headless paragraph in `tech.md` (P0) | Content outline |
| AGENTS-IDX (`AGENTS.md` line) | Index | Discovery of governing steering | 5.1, 5.2 | IF, `execution-mode.md` (P0) | Exact line |

The "interfaces" here are content contracts: required statements and prohibited content. Implementation may word the text freely within these contracts. It must follow `docs/writing-guide.md` style (short sentences, no em dashes).

### IF: `.kiro/steering/implementation-first.md`

Required structure, matching `execution-mode.md`:

1. `# Implementation first: run it, do not rewrite it`
2. `## Rule`
   - A request to exercise or produce functionality is fulfilled by running the existing documented implementation: the retained live driver, the WordCraft CLI bridge and the documented skill flows. Do not create substitute code. (1.1)
   - Do not write new scripts, run inline code fragments (for example `node -e` or ad-hoc PowerShell pipelines), or reverse-engineer test drivers to answer such a request. The single exception: the user explicitly requests code. The rule must contain no list of waiving purposes. (1.2)
   - If a required flow seems missing or broken, say so plainly and ask the user for guidance. Do not silently substitute code. (1.3)
3. `## Test assets are not answers`
   - Test suites and drivers are regression assets. Do not run, read or reverse-engineer them to answer a user-facing document or functionality request. (4.1)
   - This does not restrict the mandatory privacy check `node tests/privacy/check-repository.cjs` or running tests during approved implementation-phase work. (4.2)
   - `tests/fantasy-cv/` is demo content. Sanctioned for document requests: `skills/targeted-cv/scripts/compile-composition.cjs` and `skills/targeted-cv/scripts/wordcraft-mcp.cjs --connect`, next to `tests/wordcraft-document-session/live-acceptance.cjs` for fictional acceptance runs. `tests/fantasy-cv/build-demo.cjs`, `test.cjs` and the headless mode of the plan player stay regression assets. (4.3, amended 2026-12-07)
4. `## Why`: one short paragraph naming the failure pattern (substitute code and a response-count success claim while the visible document stayed empty). It must contain no candidate data.
5. `## Scope`: applies to all agent work in this repository. Live routing and verification are defined in `tech.md`; where work runs is defined in `execution-mode.md`. It does not override privacy, review or commit gates.

Invariants: no restatement of the `tech.md` routing or verification rules (reference only); no candidate data; no quantitative thresholds.

### TECH-RV: `tech.md` "Routing and verification" subsection

Placed as `### Routing and verification` between the CLI/PATH note and `### Headless demo`. Required statements:

- **Routing** (2.1): A document request goes to the live bridge so that creation, edits and saves happen in the visible desktop session. Fictional demo or acceptance documents use `live-acceptance.cjs` as shown above. Candidate documents are composed with `skills/targeted-cv/scripts/compile-composition.cjs` from the explicitly selected private facts file and editorial plan into a fresh ignored output folder, then played live with `skills/targeted-cv/scripts/wordcraft-mcp.cjs --connect`; the agent starts the desktop app with a control port when it is not running. The host-MCP flow in `skills/targeted-cv/references/document-session.md` applies only when the host has a WordCraft MCP server registered. (amended 2026-12-07)
- **No headless substitute** (2.2): Headless generation is not a substitute for live authoring unless the user explicitly asks for it. Cross-reference "Headless demo" below without restating it.
- **Regression assets** (2.3, amended 2026-12-07): The fictional demo data and the headless mode of the plan player are regression assets, never candidate input. A plan composed from the selected private inputs is played through the bridge only with the player's live mode, which verifies the read-back and the saved files.
- **Read-back** (3.1): After any live run, read back the live document text (for example `get_text`) before reporting success. A driver receipt is supporting evidence only.
- **Saved artifact** (3.2): Before reporting a save, confirm that the saved file exists and contains the expected content.
- **No count-based success** (3.3): MCP response counts alone are never success. An unverified run is reported as partial or failed execution.
- **Contradiction** (3.4): If the user's observation contradicts the agent's evidence, report the contradiction, treat the user's observation as authoritative and diagnose from the actual logs. No numeric threshold.

Invariants: the existing command blocks, driver mechanics and headless paragraph are not edited.

### AGENTS-IDX: `AGENTS.md` defaults line

Exact target line:

```
- Default files: `product.md`, `tech.md`, `structure.md`, `implementation-first.md`, `execution-mode.md`
```

No other `AGENTS.md` edits (5.2).

## Error Handling

### Error Strategy
These are implementation-time conditions, not runtime errors:
- **`tech.md` drifted since design** (line numbers or section headings moved): place the subsection relative to the "### Headless demo" heading, not by line number. If the live-authoring section was restructured, stop and revalidate the design.
- **Driver or skill-flow path no longer exists**: stop and report a revalidation trigger. Do not invent a replacement path.
- **Privacy check finds a match**: treat it as a blocker before staging, per `privacy.md`.

## Testing Strategy

Verification uses existing tools and review only. Requirement 1.2 forbids new scripts.

- **T1 Unchanged file** (1.4): `git diff --exit-code -- .kiro/steering/execution-mode.md` reports no change.
- **T2 Rule content** (1.1-1.3, 4.1-4.3): review `implementation-first.md` against the IF content outline. `rg -n "debug|tooling" .kiro/steering/implementation-first.md` finds no waiver list. The file names the sanctioned scripts (`live-acceptance.cjs`, `compile-composition.cjs`, `wordcraft-mcp.cjs --connect`) and exempts the privacy check.
- **T3 tech.md scope** (2.1-3.4): `git diff .kiro/steering/tech.md` shows only the new subsection and the `Updated:` line. Review each of the seven required statements. `rg -n "receipt" .kiro/steering/tech.md` shows the receipt described as supporting evidence only.
- **T4 Index** (5.1, 5.2): `rg -n "Default files" AGENTS.md` matches the exact target line, and the `AGENTS.md` diff is one line.
- **T5 Privacy** (all): `node tests/privacy/check-repository.cjs private/cv-facts.json` passes on the working tree and the staged content before commit.
- **Behavioral confirmation** (outside this spec): the separately scheduled G5 live run is the first real test of the routing and verification rules.

### Security Considerations
- The new texts must contain no candidate data, machine-specific private paths or identifying filenames. The existing generic `outputs/` references follow `privacy.md`.
