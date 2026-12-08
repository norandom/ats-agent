# Connect your agent to the open WordCraft document

Set this up once on the machine where you will use the skill. WordCraft MCP must connect to the desktop app so you can watch and edit the same document.

The skill works in WordCraft through bundled Node.js scripts in its `scripts/` folder. For a CV or cover letter the agent composes a plan from your facts and its editorial plan, then plays it in the visible WordCraft window through `wordcraft-cli mcp --connect`. Reading a document and changing it use short plans played the same way. You need Node.js 22 or later, WordCraft desktop and `wordcraft-cli`; no MCP server has to be registered in your host. Registering one (below) is optional.

## Start WordCraft with a control port

Install WordCraft desktop and its CLI. The project has exercised desktop version 0.10.0. Make `wordcraft-cli` available on PATH, or use its full installed path in your host configuration or the `WORDCRAFT_CLI` environment variable for the scripts. Install Node.js 22 or later so the agent can run `node`.

On Windows, start a new interactive instance from PowerShell:

```powershell
& 'C:/Program Files/WordCraft/WordCraft.exe' --control 7981
```

Adjust the executable path to your installation. Dismiss any restore prompt yourself and select the document you intend to work on. Keep this instance open. If you choose another port, use that same port below. If WordCraft is not running when a document is due, the agent starts it this way itself; if it is running without a control port, the agent asks you before restarting it.

## Create and change documents with the bundled scripts

The agent runs these commands from PowerShell, with the installed skill folder as `<skill>`, your private files and a new output folder:

```powershell
node <skill>/scripts/compile-composition.cjs <private-facts.json> <private-editorial.json> en <new-output-folder>
$env:WORDCRAFT_CLI = 'C:/Program Files/WordCraft/wordcraft-cli.exe'
node <skill>/scripts/wordcraft-mcp.cjs <new-output-folder>/mcp-plan.json --connect 127.0.0.1:7981
```

The second script reads the document text back, compares it with the plan, checks the saved `cv-en.docx` (or `letter-en.docx`) and renders every page. For a letter it also measures the layout against the German letter checklist. The agent then confirms the saved file with `wordcraft-cli text`. To change an existing document, the agent first reads it with an inspection plan, then plays an edit plan that replaces exact text, saves a new version in its own folder and checks the result word for word. If what you see in the window differs from what the agent reports, say so; your observation takes precedence. See [authoring with the bundled scripts](../skills/targeted-cv/references/application-documents.md#author-with-the-bundled-scripts) for the plan formats and the limits of this route.

## Optional: register the MCP server in your host

The scripts above do not need this. Register a server only if you want your host to call WordCraft tools directly. Configure a stdio MCP server with these values:

| Setting | Value |
| --- | --- |
| Command | `wordcraft-cli` |
| Arguments | `mcp`, `--connect`, `127.0.0.1:7981` |

For hosts that accept an `mcpServers` JSON configuration:

```json
{
  "mcpServers": {
    "wordcraft": {
      "command": "wordcraft-cli",
      "args": ["mcp", "--connect", "127.0.0.1:7981"]
    }
  }
}
```

Use your host's own configuration interface if its format differs. Restart or reconnect its MCP client after saving. The host starts the CLI server; you do not also need to run that command in another terminal.

The `--connect` argument selects the desktop connection. Plain `wordcraft-cli mcp` starts a headless session and does not provide this skill's live desktop experience. File-access root flags belong to headless mode and cannot be combined with `--connect` in the tested CLI.

## Confirm the connection before supplying personal data

Open an empty or fictional document and ask the agent to check the WordCraft connection. It should read the document identity and text without changing it, using an inspection plan with the bundled player. Then ask it to create a short fictional draft in the visible window and save it to a new test file.

If the connection fails, check that the app is running with the selected control port, the CLI path (or `WORDCRAFT_CLI`) is correct and, if you registered one, the host has reconnected its MCP server. Keep the port on the local machine. The tested Windows host and WordCraft app run together; a host inside WSL may need a different address and is not covered by that desktop setup. Debian WSL is used for release CI, not required for normal CV authoring.

Once the test works, follow [the application workflow](application-workflow.md). Your host handles reasoning and skill instructions; WordCraft handles document operations. Both receive the content needed for those operations, so use tools and services you trust with your candidate data.
