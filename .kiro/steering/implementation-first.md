# Implementation first: run it, do not rewrite it

## Rule

Fulfil a request to exercise or produce functionality by running the existing documented implementation: the retained live driver, the WordCraft CLI bridge and the documented skill flows. Do not create substitute code.

- Do not write new scripts, run inline code fragments (such as `node -e` or ad-hoc PowerShell pipelines), or reverse-engineer test drivers to answer such a request.
- The single exception: the user explicitly requests code.
- If a required flow seems missing or broken, say so plainly and ask the user for guidance. Do not silently substitute code.

## Test assets are not answers

- Apart from running the sanctioned live driver named below, test suites and drivers are regression assets. Do not run, read or reverse-engineer them to answer a user-facing document or functionality request.
- This does not restrict the mandatory privacy check (`node tests/privacy/check-repository.cjs`) or running tests during approved implementation-phase work.
- `tests/fantasy-cv/` is demo content. `tests/wordcraft-document-session/live-acceptance.cjs` is the only sanctioned live driver. `tests/fantasy-cv/build-demo.cjs` and its plan output stay regression assets, even when piped through the live bridge.

## Why

A session asked to produce a document live wrote a new bridge driver, ran inline fragments and studied test drivers instead of running the documented flow. It then reported a raw MCP response count as success while the open document stayed empty. Running the existing implementation keeps results observable and avoids untested substitutes.

## Scope

Applies to all agent work in this repository. Live document routing and result verification are defined in `tech.md` ("Live WordCraft authoring", "Routing and verification"). Where work runs is defined in `execution-mode.md`. This rule does not override privacy, review or commit gates.
