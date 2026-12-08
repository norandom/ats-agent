# Implementation first: run it, do not rewrite it

## Rule

Fulfil a request to exercise or produce functionality by running the existing documented implementation: the retained live driver, the composed-plan route for documents, the WordCraft CLI bridge and the documented skill flows. Do not create substitute code.

- Do not write new scripts, run inline code fragments (such as `node -e` or ad-hoc PowerShell pipelines), or reverse-engineer test drivers to answer such a request.
- The single exception: the user explicitly requests code.
- If a required flow seems missing or broken, say so plainly and ask the user for guidance. Do not silently substitute code.

## Test assets are not answers

- Apart from running the sanctioned scripts named below, test suites and drivers are regression assets. Do not run, read or reverse-engineer them to answer a user-facing document or functionality request.
- This does not restrict the mandatory privacy check (`node tests/privacy/check-repository.cjs`) or running tests during approved implementation-phase work.
- Sanctioned for document requests: `skills/targeted-cv/scripts/compile-composition.cjs` (composes a CV or Germany cover letter plan from the explicitly selected private facts file and editorial plan) and `skills/targeted-cv/scripts/wordcraft-mcp.cjs --connect` (plays that plan, or a host-written inspection or edit plan, live in the visible window, then verifies read-back and saved files). They need no host-registered WordCraft MCP server; start WordCraft with `--control <port>` when it is not running. Next to them stands the live driver `tests/wordcraft-document-session/live-acceptance.cjs` for fictional acceptance runs. Run them as documented in `tech.md`; do not edit, wrap or reimplement them for a request.
- The fictional data under `tests/fantasy-cv/` (`facts.json`, `offer.json`) is demo content, never candidate input. `tests/fantasy-cv/build-demo.cjs`, `test.cjs` and the headless mode of `wordcraft-mcp.cjs` stay regression assets.

## Why

A session asked to produce a document live wrote a new bridge driver, ran inline fragments and studied test drivers instead of running the documented flow. It then reported a raw MCP response count as success while the open document stayed empty. Running the existing implementation keeps results observable and avoids untested substitutes.

## Scope

Applies to all agent work in this repository. Live document routing and result verification are defined in `tech.md` ("Live WordCraft authoring", "Routing and verification"). Where work runs is defined in `execution-mode.md`. This rule does not override privacy, review or commit gates.
