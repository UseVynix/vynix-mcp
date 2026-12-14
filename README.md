# Vynix MCP Server

[![npm version](https://img.shields.io/npm/v/@usevynix/mcp-server)](https://www.npmjs.com/package/@usevynix/mcp-server)
[![npm downloads](https://img.shields.io/npm/dm/@usevynix/mcp-server)](https://www.npmjs.com/package/@usevynix/mcp-server)
[![license](https://img.shields.io/github/license/UseVynix/vynix-mcp)](LICENSE)
[![ci](https://img.shields.io/github/actions/workflow/status/UseVynix/vynix-mcp/ci.yml?branch=main)](https://github.com/UseVynix/vynix-mcp/actions)
[![vynix-mcp MCP server](https://glama.ai/mcp/servers/UseVynix/vynix-mcp/badges/score.svg)](https://glama.ai/mcp/servers/UseVynix/vynix-mcp)

Model Context Protocol server for Vynix. It gives coding agents direct access to visual feedback, bug reports, screenshots, diagnostics, comments, and issue workflows so agents can reason from real context instead of guessing.

## Why Vynix

- Feedback with evidence: page metadata, target element, screenshot, console/network context.
- End-to-end execution: inspect feedback, diagnose, generate coding prompts, create GitHub issues, update status, comment.
- Agent-safe hints: read-only/idempotent/open-world annotations for better approval behavior in MCP clients.
- Registry-ready metadata for modern MCP directories.

## Architecture

```mermaid
flowchart LR
  A[MCP Client\nClaude/Cursor/Copilot/VS Code] -->|stdio or streamable-http| B[Vynix MCP Server]
  B --> C[Vynix API]
  B --> D[GitHub API via Vynix backend]
  C --> E[Projects]
  C --> F[Annotations]
  C --> G[Screenshots and diagnostics]
```

## Features

- 17 production tools for read and write workflows.
- Resource catalog for server metadata, tool/prompt/skill references, and contextual summaries.
- Workflow prompts for QA, release readiness, PM briefings, and engineering planning.
- Dual transport support: `stdio` and Streamable HTTP.
- Auth via API token or email/password refresh flow.

## Installation

Node.js 18+ is required.

### NPX (recommended)

```json
{
  "mcpServers": {
    "vynix": {
      "command": "npx",
      "args": ["-y", "@usevynix/mcp-server"],
      "env": {
        "VYNIX_API_URL": "https://www.vynix.in",
        "VYNIX_API_TOKEN": "PASTE_YOUR_TOKEN_HERE"
      }
    }
  }
}
```

### npm global install

```bash
npm install -g @usevynix/mcp-server
vynix-mcp
```

### Docker

```bash
docker run --rm -i \
  -e VYNIX_API_URL=https://www.vynix.in \
  -e VYNIX_API_TOKEN=PASTE_YOUR_TOKEN_HERE \
  ghcr.io/usevynix/vynix-mcp:latest
```

### Local development

```bash
git clone https://github.com/UseVynix/vynix-mcp.git
cd vynix-mcp
npm install
npm run build
npm run check
node dist/index.js
```

## Client Configuration

### Claude Desktop

Use `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "vynix": {
      "command": "npx",
      "args": ["-y", "@usevynix/mcp-server"],
      "env": {
        "VYNIX_API_TOKEN": "PASTE_YOUR_TOKEN_HERE"
      }
    }
  }
}
```

Diagnostics are written to stderr; stdout is reserved for the protocol stream.

### Cursor

Use `~/.cursor/mcp.json`.

```json
{
  "mcpServers": {
    "vynix": {
      "command": "npx",
      "args": ["-y", "@usevynix/mcp-server"],
      "env": {
        "VYNIX_API_TOKEN": "PASTE_YOUR_TOKEN_HERE"
      }
    }
  }
}
```

### VS Code with GitHub Copilot

1. Install Node.js 18 or later where the Copilot session runs. In [Vynix](https://www.vynix.in/mcp), create an API token and make it available to that host as the `VYNIX_API_TOKEN` environment variable. Keep the token out of JSON files and source control.
2. In VS Code, start a chat with the **Copilot** harness. Open the Command Palette, run **Chat: Open Customizations**, choose **MCP Servers → Add Server**, and select **Global → Copilot Global**. The native file is `$COPILOT_HOME/mcp-config.json`, or `~/.copilot/mcp-config.json` if `COPILOT_HOME` is unset.
3. Add the `vynix` entry below to the file’s existing `mcpServers` object. Keep any other server entries. The example enables just one read-only tool so you can check the connection before enabling more.

```json
{
  "mcpServers": {
    "vynix": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@usevynix/mcp-server"],
      "env": {
        "VYNIX_API_TOKEN": "${VYNIX_API_TOKEN}"
      },
      "tools": ["list_projects"]
    }
  }
}
```

4. Open a new Copilot chat and ask: **“Use Vynix’s `list_projects` tool to show my projects.”** Approve the read-only call if prompted. A returned project list, even if empty, confirms the connection. After it works, add only the [Vynix tool names](./docs/tools.md) you need to the `tools` array. For example, add `list_annotations` to browse project feedback.

#### Set the token on Windows

If you use PowerShell, close all VS Code windows first, then run this from your project folder. The token is entered at a hidden prompt and is set only for the current PowerShell process and programs it launches.

```powershell
$env:VYNIX_API_TOKEN = [System.Net.NetworkCredential]::new('', (Read-Host 'Vynix API token' -AsSecureString)).Password
code .
```

If Copilot runs in WSL, over SSH, or in a Dev Container, provide the token and Node.js on that host. Setting the variable on your Windows desktop alone won’t configure the remote session.

#### Already using `.vscode/mcp.json`?

You don’t need to remove a working setup. VS Code can forward eligible existing entries to Copilot, but `servers` and `${input:...}` are not the native Copilot format. If the server doesn’t appear in Copilot, move its entry to Copilot Global, use `mcpServers`, and switch the token to the `${VYNIX_API_TOKEN}` reference above. Avoid keeping two entries for Vynix in the same session.

See [Microsoft’s MCP configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) for configuration locations, forwarding, and migration.

### Windsurf

Use your Windsurf MCP config file with this server block:

```json
{
  "mcpServers": {
    "vynix": {
      "command": "npx",
      "args": ["-y", "@usevynix/mcp-server"],
      "env": {
        "VYNIX_API_TOKEN": "PASTE_YOUR_TOKEN_HERE"
      }
    }
  }
}
```

### Gemini CLI

Use `~/.gemini/settings.json` (or a project-level `.gemini/settings.json`):

```json
{
  "mcpServers": {
    "vynix": {
      "command": "npx",
      "args": ["-y", "@usevynix/mcp-server"],
      "env": {
        "VYNIX_API_TOKEN": "PASTE_YOUR_TOKEN_HERE"
      }
    }
  }
}
```

### ChatGPT connectors

For hosted mode, use the Streamable HTTP endpoint:

- Base URL: `https://mcp.vynix.in/mcp`
- OAuth discovery: `/.well-known/oauth-authorization-server`

### Generic mcp.json

See [examples/configs/mcp.json](examples/configs/mcp.json).

## Authentication

Environment variables:

- `VYNIX_API_URL` (optional, default: `https://www.vynix.in`)
- `VYNIX_API_TOKEN` (recommended)
- `VYNIX_API_EMAIL` and `VYNIX_API_PASSWORD` (fallback login mode)
- `VYNIX_MCP_MODE` (`stdio` or `http`)
- `VYNIX_MCP_HOST`, `VYNIX_MCP_PORT`, `VYNIX_MCP_PATH` (HTTP mode)

Generate a token from: <https://www.vynix.in/mcp>

## Tools, Prompts, and Resources

- Tool reference: [docs/tools.md](docs/tools.md)
- Prompt reference: [docs/prompts.md](docs/prompts.md)
- Resource reference: [docs/resources.md](docs/resources.md)
- Skill/workflow reference: [docs/skills.md](docs/skills.md)
- Deployment guide: [docs/deployment.md](docs/deployment.md)
- Troubleshooting guide: [docs/troubleshooting.md](docs/troubleshooting.md)
- Agent discovery guide: [docs/agent-discovery.md](docs/agent-discovery.md)
- LLM index file: [llms.txt](llms.txt)
- Directory listing tracker: [docs/listings-status.md](docs/listings-status.md)

## Examples

- Conversation workflows: [examples/workflows](examples/workflows)
- Prompt library (100+ prompts): [examples/prompts.md](examples/prompts.md)

## Troubleshooting

- `Not configured` error: set `VYNIX_API_TOKEN` or both `VYNIX_API_EMAIL` and `VYNIX_API_PASSWORD`.
- `401` errors: regenerate token and verify API URL.
- No tools listed: confirm the MCP config key (`mcpServers` vs `servers`) for your client.
- Hosted mode not reachable: verify `VYNIX_MCP_MODE=http` and check `/health`.
- Client-specific setup issues (Claude Desktop, Gemini CLI): see [docs/troubleshooting.md](docs/troubleshooting.md).

## FAQ

### Does this send data to third-party AI providers?

Only `diagnose_annotation` can invoke external AI providers through your Vynix workspace configuration.

### Is this read-only?

No. It includes read tools and write tools. MCP annotations identify mutating/open-world calls so clients can request confirmation.

### Can I self-host?

Yes. Run in stdio mode locally or HTTP mode behind your own infrastructure.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). For local validation run:

```bash
npm run check
```

## Security

- Never commit API tokens.
- Prefer short-lived tokens where possible.
- See [SECURITY.md](SECURITY.md) (create one if your org requires a disclosure policy).

## License

[MIT](LICENSE)

## Changelog

[CHANGELOG.md](CHANGELOG.md)
