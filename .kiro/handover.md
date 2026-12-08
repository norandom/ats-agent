# Project handover

Updated: 2026-12-07 (Claude Code session). This handover supersedes the previous one. It is now tracked in Git by user decision, because development continues on a different PC. Keep it generic: no candidate data, no private paths.

## Resume here

**No job is in progress.** Development continues on another PC; start by setting that machine up (see "New PC setup"), then wait for a user request or pick from "Open work".

What changed on 2026-12-07:

- The `targeted-cv` skill now uses a CLI that wraps the WordCraft calls. Bundled Node.js scripts in `skills/targeted-cv/scripts/` author CVs and cover letters, inspect documents and apply targeted edits live in the visible desktop window over `wordcraft-cli mcp --connect`. No WordCraft MCP server registered in the agent host is needed.
- Steering (`tech.md` "Routing and verification", `implementation-first.md`, `structure.md`), the skill references, the docs and the release inventory describe that route.
- The earlier rule that a composed plan must not be played through the live bridge is gone. It had stopped agents from producing any candidate document.

Before any spec, implementation or document work, read this steering:

- `.kiro/steering/privacy.md` (mandatory)
- `.kiro/steering/implementation-first.md`: run the documented implementation; no substitute code unless the user explicitly asks for code.
- `.kiro/steering/tech.md` "Live WordCraft authoring" > "Routing and verification": the live route, read-back duty, no response-count success, the user's observation is authoritative.
- `.kiro/steering/execution-mode.md`: foreground by default.

User working preferences recorded this session:

- Implementation tasks go to Opus subagents at high or xhigh effort; the main session reviews the diff and verifies live.
- Do not propose new tools when the repository already has code for the purpose. Look under `tests/` and `skills/targeted-cv/scripts/` first.
- When asked for a document, produce it. Start WordCraft yourself; do not stop because a host MCP server is missing.

## Producing documents live (the sanctioned route)

Run from the repository root in PowerShell. `<port>` is the control port (47831 was used on the old PC).

```powershell
# 1. WordCraft desktop with a control endpoint. Check first, start it yourself if it is not running.
Get-Process wordcraft -ErrorAction SilentlyContinue
Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort <port> -State Listen -ErrorAction SilentlyContinue
Start-Process "<WordCraft install>\wordcraft.exe" -ArgumentList "--control","<port>"

# 2. Compose a plan into a fresh ignored folder (CV, or letter when the editorial plan has "document": "letter").
node skills/targeted-cv/scripts/compile-composition.cjs private\<facts>.json private\<editorial>.json en|de outputs\<fresh-dir>

# 3. Play it live and verify.
$env:WORDCRAFT_CLI = "<WordCraft install>\wordcraft-cli.exe"
node skills/targeted-cv/scripts/wordcraft-mcp.cjs outputs\<fresh-dir>\mcp-plan.json --connect 127.0.0.1:<port>

# 4. Check the saved file (this export prefixes list items with a bullet and a tab).
& $env:WORDCRAFT_CLI text outputs\<fresh-dir>\cv-<lang>.docx
```

- Success is exit 0 with `"readback":"exact"`, the saved file present with the expected text, the rendered pages reviewed, and the user's confirmation of what they see.
- Inspection and edits use the same player: an inspection plan (`[]` for the open document, or one `open_document` step for a copy in the plan folder) writes `current-text.json`; an edit folder holds `baseline-text.json`, `expected-text.json` and a plan of `select_text`, `type_text`, `save_document`, `open_document`. The player refuses an edit when the baseline is stale or a target does not occur exactly once. Details: `skills/targeted-cv/references/application-documents.md`, "Inspect and edit with the bundled scripts".
- Every run needs its own folder under `outputs/`. Private facts, editorial plans, plans, renders and documents stay in ignored `private/` or `outputs/`.
- Fictional acceptance runs still use `tests/wordcraft-document-session/live-acceptance.cjs` as described in `tech.md`.
- WordCraft was found not running three times between runs on 2026-12-07; the cause was not established (the user may have closed it). Always check the process and the port before a run.

## New PC setup

`private/`, `outputs/` and `examples/` are Git-ignored and do **not** travel with the repository. On the new PC:

- Copy `private/` (the selected facts file and the application folders with their editorial plans) through a channel you trust. Without it no candidate document can be composed. Copy `outputs/` only if earlier evidence or documents are needed.
- Install WordCraft desktop and `wordcraft-cli` (0.10.0 was exercised), Node.js 22 or later, and pnpm (`packageManager` in `package.json`). `uvx` is needed for the pinned `check-jsonschema` validation used by the references and some tests.
- Follow the user's workstation rules for caches and temporary files on that machine.
- Smoke test before using personal data: compose and play the fictional fixture (`tests/fantasy-cv/README.md`), then run `node --test tests/fantasy-cv/*.test.cjs` and `pnpm run release:test`.
- The local support folders `.agents/` (Kiro skills, with the local patch that lists `implementation-first.md` and `execution-mode.md` as core steering), `.codex/`, `.opencode/` and `.kiro/settings/` are now tracked and travel with the repository.

## Verified state at handover (2026-12-07)

- Six suites (`tests/fantasy-cv`, `wordcraft-document-session`, `wordcraft-application-documents`, `targeted-application-strategy`, `live-application-refinement`, `portable-candidate-profile`): 201 pass, 0 fail, 2 skipped (the skips existed before).
- `pnpm run release:test`: 28 of 28. `pnpm run release:check`: passed. `node tests/privacy/check-repository.cjs private/cv-facts.json`: passed.
- Live, on the final code: a fictional cover letter (exact read-back, layout checklist passed, typography left `not_assessed` for visual review) and a candidate CV (exact read-back, two pages), both confirmed from the saved files. A subagent also ran fictional live cases for a CV, English and German letters, inspection, a targeted edit and refused edits.
- The user confirmed the live process and the CV looked good.

## Open work

- **Stale historical live evidence.** Pinned live receipts from earlier milestones (document-session final acceptance, the M4 refinement index) hash `SKILL.md` and the references, which changed. Replays will report runtime drift. Fresh live evidence is needed before the next release gate; nothing was rerun.
- **Not yet exercised:** a cover letter from real private input (no letter input exists for the current application, which is CV only); the changed drivers `tests/wordcraft-application-documents/letter-live.cjs` and `acceptance-live.cjs` in live mode; a build of the release package (needs `zip` or the Dagger pipeline).
- **CLI limits:** body text only (no headers or footers beyond the CV page footer the composer creates); one letter profile (`de-letter-b-1`, no signature image); the built-in CV layout; it does not raise the window, write document-session or manifest records, or reconcile an interrupted run. If a later edit in a multi-edit plan is refused, earlier edits stay unsaved in the window and the next run backs them up first.
- **Specs with amendment notes.** `wordcraft-document-session` and `wordcraft-application-documents` (requirements) and `portable-skill-release` (design) keep their approved text and carry a 2026-12-07 note listing where the CLI route differs. Rewriting those requirements is a possible follow-up.
- **Unfinished spec tasks from before:** `live-application-refinement` tasks 8 to 10 and `portable-skill-release` tasks 6 to 7 are unchecked in their `tasks.md`. Check them with `$kiro-spec-status` before planning; several assume the host-MCP flow.
- **Semantic review evidence.** `tests/targeted-application-strategy/semantic-cases/observed-v1.2.json` was re-recorded automatically after the reference edits (only runtime hashes changed) and kept by user decision.

## Notes on specific files

- `tests/wordcraft-document-session/bridge-replay-probe.cjs` is a discovery probe against a synthetic loopback server. It is tracked now but is **not** a sanctioned route; never run it to answer a request.
- `tests/wordcraft-document-session/foundation.cjs` re-exports the bridge client from `skills/targeted-cv/scripts/wordcraft-bridge.cjs`; there is one copy of the client, the composer, the player and the letter layout code.
- `release/rights.json` records an `origin_ref` per asset. After a commit that adds or changes shipped assets, refresh those references to that commit (precedent: commit `55f6163`).

## Earlier record (closed)

- G5, the failed 2026-11-06 live run: an ad-hoc converter emitted invalid JSON for every tool call, so nothing executed. Rerun through the live driver on 2026-11-30 and confirmed by the user.
- The legacy Python scorer was retired on 2026-11-06; it never authored documents.
