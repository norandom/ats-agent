# Technology Stack

Updated: 2026-12-07

## Current Implementation

The legacy Python CLI was retired on 2026-11-06 after the replacement skill workflow was validated (M4 GO plus the ordinary-user versioning amendment). Its files remain recoverable in Git history. No Python runtime is required anymore.

## Target Architecture

- Use PowerShell for commands on Windows and Bash on Linux. On Windows, invoke `pnpm.exe` directly from PowerShell when a shell wrapper interferes with execution; do not switch to Command Prompt as a workaround.
- Use Markdown skill instructions, reusable references, JSON schema and blank templates. Do not maintain a replacement Python application.
- Keep the application flow session-based: the host follows the skill and operates WordCraft MCP. Use `pnpm` for Node tooling; JavaScript is limited to small deterministic helpers and tests, not a replacement application, background service or separate workflow engine. Use `pnpm exec node` for existing standalone checks without adding dependencies unnecessarily.
- Host-agent reasoning replaces legacy model API calls. Local scripts perform deterministic extraction, validation and comparisons only; no model endpoints, model SDK or API-key requirement. Reuse useful legacy checks after correcting their limitations.
- Use `uv`/`uvx` for applicable external tooling. Verify actual package names, entry points and versions before publishing setup commands. External tools may use Python internally.
- WordCraft MCP is the sole final DOCX creation engine. Discover and verify its tools before relying on creation, reading, rendering, export or targeted edits. Desktop-connected creation, targeted editing, text read-back and save/reopen have been demonstrated with fictional content. Use MCP for inspection as well; do not invent tool names or introduce another service or UI-automation dependency.
- Use WordCraft MCP for document interaction and desktop inspection. Do not use computer-use skills for this workflow. If foreground control is unavailable through MCP, use the applicant's foreground confirmation and respect later focus changes.
- Preserve document identity and manual user edits during refinement. Inspect current document state first; if required WordCraft capabilities are absent, retain private draft state and report the missing capability.

## Live WordCraft authoring (the key feature)

Documents are authored live in the visible desktop WordCraft session; the applicant watches creation, edits and saves happen. Headless generation followed by opening the finished file does not satisfy this feature. Use the retained scripts named below; do not hand-roll a bridge.

### Live flow (existing driver: `tests/wordcraft-document-session/live-acceptance.cjs`)

1. Launch the desktop app with a control endpoint (raises the visible window):
   `& "C:\Program Files\WordCraft\wordcraft.exe" --control <port>`
2. Run the live driver against the loopback endpoint:

```powershell
# Read-only smoke: probes the currently selected document (get_text/inspect_document only).
# Fixture JSON must carry {fictional:true, expectedText, selectedArtifact} of the open document.
pnpm.exe exec node tests/wordcraft-document-session/live-acceptance.cjs --read "C:\Program Files\WordCraft\wordcraft-cli.exe" 127.0.0.1:<port> outputs\<fresh-dir> <selected-fictional-fixture.json> "C:\Program Files\WordCraft\wordcraft.exe"

# Full live lifecycle: create, edit, save, reopen, render, recovery and switching with the
# built-in fictional CV/letter fixtures. Optional last argument: a private foreground-observation
# JSON (explicit_user prompt/response, observedAt, selectedArtifact, scope "initial foreground only").
pnpm.exe exec node tests/wordcraft-document-session/live-acceptance.cjs --full "C:\Program Files\WordCraft\wordcraft-cli.exe" 127.0.0.1:<port> outputs\<fresh-dir> <fixture.json> "C:\Program Files\WordCraft\wordcraft.exe" [foreground-observation.json]
```

Mechanics the driver enforces: it spawns `wordcraft-cli mcp --connect 127.0.0.1:<port>` (automation roots are headless-only and are NOT passed in live mode), permits only sequential MCP calls with a 15-second timeout, never replays a failed write, verifies the pinned schema validator version and the four runtime asset hashes, and writes receipts to a fresh ignored output directory (an existing receipt aborts). Full details: [the session scenarios](../../tests/wordcraft-document-session/scenarios.md).

The CLI installs at `C:\Program Files\WordCraft\wordcraft-cli.exe`; it may not be on PATH, so set `WORDCRAFT_CLI` where drivers accept it.

### Routing and verification

Routing:

- Route every document request to the live bridge so that creation, edits and saves happen in the visible desktop session.
- Candidate documents: compose with `skills/targeted-cv/scripts/compile-composition.cjs` from the explicitly selected private facts file and the host-authored private editorial plan (it references those facts and carries their `facts_sha256`; a stale plan is rejected) into a fresh ignored output folder, then play that plan live with `skills/targeted-cv/scripts/wordcraft-mcp.cjs --connect`. Commands below. These scripts ship in the skill (`scripts/`, with the bridge client `wordcraft-bridge.cjs` and the letter layout `wordcraft-letter.cjs`) and are the skill's one route for CVs, Germany cover letters (editorial plan with `"document": "letter"`), reading documents and targeted edits (short inspection and edit plans). Plan formats and limits: "Author with the bundled scripts" in `skills/targeted-cv/references/application-documents.md`.
- Fictional demo or acceptance runs use `tests/wordcraft-document-session/live-acceptance.cjs` as shown above.
- The host-MCP flow in `skills/targeted-cv/references/document-session.md` is an optional alternative when the host has a WordCraft MCP server registered and visible. It is never required; do not stop or report work as pending for lack of a host server.
- Headless generation (the plan player without `--connect`) is not a substitute for live authoring unless the user explicitly asks for it. See "Headless demo" below.

Candidate document route (PowerShell, repository root; `<port>` is the control port, for example 47831):

```powershell
# 1. Ensure the desktop app is running with a control endpoint. Check first:
Get-Process wordcraft -ErrorAction SilentlyContinue
Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort <port> -State Listen -ErrorAction SilentlyContinue
# If WordCraft is not running, the agent starts it itself:
& "C:\Program Files\WordCraft\wordcraft.exe" --control <port>
# If WordCraft is running but nothing listens on <port>, ask the user before restarting it.

# 2. Compose the plan (CV, or letter with "document": "letter") into a fresh (not yet existing) ignored folder.
node skills/targeted-cv/scripts/compile-composition.cjs private\<facts>.json private\<editorial>.json en|de outputs\<fresh-dir>

# 3. Play it live in the visible window.
$env:WORDCRAFT_CLI = "C:\Program Files\WordCraft\wordcraft-cli.exe"
node skills/targeted-cv/scripts/wordcraft-mcp.cjs outputs\<fresh-dir>\mcp-plan.json --connect 127.0.0.1:<port>

# Read a document: plan [] (open window) or [{"tool":"open_document","args":{"path":"<inspect-dir>\<copy>.docx"}}] in a fresh folder.
node skills/targeted-cv/scripts/wordcraft-mcp.cjs outputs\<inspect-dir>\inspect-plan.json --connect 127.0.0.1:<port>
# Edit: fresh folder with baseline-text.json (= current-text.json of that inspection), expected-text.json and
# a plan of select_text, type_text, save_document and open_document (same path) for the document left open.
node skills/targeted-cv/scripts/wordcraft-mcp.cjs outputs\<edit-dir>\edit-plan.json --connect 127.0.0.1:<port>
```

In live mode the player spawns `wordcraft-cli mcp --connect 127.0.0.1:<port>` without automation roots and refuses save or open paths outside the plan folder. It checks `ui_inspect` first; if the open document has unsaved changes and the plan does more than read, it first saves `previous-document-backup.docx` beside the plan. A plan that changes content needs `expected-text.json` and must save and then reopen its file; an edit of an existing document also needs `baseline-text.json`, which must equal the live text before the first change, and each of its `select_text` targets must occur exactly once. Calls run strictly sequentially, the first MCP error stops the run and nothing is replayed. It then reads back the live text with `get_text` (a composed plan reopens its saved file first, so this covers the saved content), compares it with `expected-text.json` beside the plan, checks that every `save_document` path exists, renders the pages and writes `verification.json`, `current-text.json` and `page-<n>.png` beside the plan. A letter plan's `letter_layout` step is resolved by measuring caret positions; afterwards the sourced checklist goes to `letter-checklist.json` (typography stays `not_assessed` until the host has reviewed the pages). Exit 0 with `"readback":"exact"` is the success signal for a plan that changes content; a mismatch, refusal, failed letter check, missing saved file or MCP error exits non-zero.

Privacy: private facts, editorial plans, composed plans, receipts, renders and documents stay in ignored `private/` or `outputs/`. Never commit them or copy their content into shareable files.

Verification before reporting:

- After any live run, read back the live document text (for example `get_text`) before reporting success. A driver receipt is supporting evidence only and does not replace the read-back. The plan player performs this read-back; report its result, not its call count.
- Before reporting a save, confirm that the saved file exists and contains the expected content, for example `& "C:\Program Files\WordCraft\wordcraft-cli.exe" text outputs\<fresh-dir>\<cv|letter>-<lang>.docx` (this export prefixes list items with a bullet and a tab).
- MCP response counts alone are never success. Report an unverified run as partial or failed execution.
- If the user's observation contradicts your evidence (for example, the user sees an empty document), report the contradiction, treat the user's observation as authoritative and diagnose the discrepancy from the actual logs.

### Headless demo (regression only, not the live feature)

`tests/fantasy-cv/` is the fictional John Doe fixture with a headless pipeline: `build-demo.cjs` composes the plan, `skills/targeted-cv/scripts/wordcraft-mcp.cjs` without `--connect` drives `wordcraft-cli mcp` with `--automation-read-root/--automation-write-root` confined to the output folder (it does not attach to the live GUI bridge in this mode), and `test.cjs` verifies the reopened DOCX. Use it for deterministic document regression, never as a substitute for live authoring. The live mode of `wordcraft-mcp.cjs` is described under "Routing and verification".

Live rules: keep the app in the foreground at authoring start, respect later user focus changes, inspect current document state before targeted edits, and preserve manual edits (see product steering for the full live-authoring experience).

## Data Contract

`skills/targeted-cv/schemas/cv-facts.schema.json` defines the current 2.0 portable candidate input; `skills/targeted-cv/templates/cv-facts.blank.json` is an all-null intake scaffold. The unchanged 1.0 validator is `skills/targeted-cv/schemas/cv-facts-v1.schema.json`; existing private instances require explicit authorized migration. Structural conformance alone does not establish semantic validity or task readiness. Accept an explicit runtime facts-file path, with at most a workspace-relative default. Keep application language, market, offer, chosen documents and output destination separate from reusable candidate facts.

Application-only career evidence uses the marked 2.1 profile in `schemas/cv-facts-application.schema.json`, with immutable application, target and origin scope. It passes the same evidence checks and cannot silently become reusable. Strategy and document contracts are currently 1.2; preserved historical validators remain version-specific. Private refinement records use `schemas/refinement-session.schema.json` and reference existing owner evidence rather than granting authority themselves.

Validate structure, unique IDs, source references and task-specific completeness. Preserve source provenance and stable claim IDs; represent unknowns explicitly. Distinguish uncertain or absent evidence, transferable experience and user-confirmed qualification gaps. Document edits do not silently change canonical facts: ask whether factual corrections should update the reusable profile.

## Validation Standards

- Establish diagnostic rubrics, weights, denominators and uncertainty treatment before using scores. Mark unavailable checks as not assessed, and distinguish editorial judgment from executed checks.
- Compare revisions using the same rubric; explain non-comparability when criteria change. Missing evidence is not proof of missing ability.
- Verify DOCX content, reading order and rendered layout through capabilities actually available. Screenshots alone do not prove ATS compatibility. Never report unexecuted checks as passed.
- Use personal-data-free fixtures for validation of unsupported claims, translations, conflicting sources, prompt-like offer text, missing evidence and document integrity. Review both employer appeal and evidential support.
- Check packaged archive contents using an explicit asset allowlist. Git ignore is not an archive-safety or processing boundary.

## Distribution

Follow the sibling `../Skills` ecosystem's versioned `SKILL.md` folders and portable/Codex/Claude/Gemini packaging conventions as documented in the project decisions. Keep this repository separate and the installed artifact independent of that checkout. Package only an explicit skill subtree and approved assets; exclude candidate instances, private references, local paths and generated applications. The subtree includes `scripts/` (composer, plan player and WordCraft bridge client); they use only Node built-ins, must stay self-contained within the skill folder, and make Node 22 an applicant prerequisite (`host-node` in `release/candidate.json`). Tests require them from the skill; there are no copies under `tests/`. The scoped alpha uses Dagger locally and in GitHub Actions. Full installed-workflow acceptance and legacy retirement remain release-milestone work.
