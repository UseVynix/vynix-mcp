# Troubleshooting MCP setup

This guide uses a symptom → cause → fix format for the two clients most often
used with Vynix MCP. Keep `VYNIX_API_TOKEN` in the client environment rather
than committing it to a configuration file.

## Claude Desktop

### The server does not appear

**Cause:** Claude Desktop is reading a different configuration file, the JSON
is invalid, or the app was not restarted after the file changed.

**Fix:** Open Claude Desktop's MCP configuration, validate the JSON, and use a
complete stdio entry like this:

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

Restart Claude Desktop after saving the file. If `npx` is not on the GUI
process's `PATH`, replace `command` with the absolute path returned by
`which npx`.

### The server starts but reports `Not configured`

**Cause:** `VYNIX_API_TOKEN` is still the placeholder, is missing, or the
fallback email/password variables are incomplete.

**Fix:** Generate or copy a token from [Vynix MCP settings](https://www.vynix.in/mcp),
replace the placeholder, and restart Claude Desktop. For fallback login mode,
provide both `VYNIX_API_EMAIL` and `VYNIX_API_PASSWORD` instead of the token.

### Claude lists no tools or the connection closes immediately

**Cause:** A diagnostic message was written to stdout, the server block is
under the wrong top-level key, or a stale process is holding the old config.

**Fix:** Keep the top-level key as `mcpServers`, restart Claude Desktop, and
run the local binary once from a terminal to inspect errors:

```bash
npx -y @usevynix/mcp-server
```

The server reserves stdout for MCP protocol messages and writes diagnostics to
stderr. Do not pipe logs into stdout.

## Gemini MCP hosts

### Gemini cannot find the local server

**Cause:** The host is using a different config location or expects a local
stdio server block rather than a shell command pasted into a prompt.

**Fix:** Add the Vynix entry to the host's MCP configuration and keep the
`mcpServers` shape unless that host documents another top-level name:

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

Restart the Gemini host after editing the file. If it launches processes with
a restricted `PATH`, use absolute paths for both Node and `npx`, or install the
package globally and set `command` to the resulting `vynix-mcp` binary.

### Gemini connects but Vynix returns `401`

**Cause:** The token is expired, copied with surrounding quotes, or the API URL
points to a different Vynix environment.

**Fix:** Create a fresh token, set `VYNIX_API_URL` and `VYNIX_API_TOKEN` in the
same server block, and verify the token is not empty. Do not put a token in
`args`; it belongs in `env`.

### Hosted HTTP mode is unreachable

**Cause:** The client is trying to start the hosted endpoint as a local command,
or the local server is configured for stdio while the client expects HTTP.

**Fix:** Use the hosted MCP URL only in clients that support Streamable HTTP:

```text
https://mcp.vynix.in/mcp
```

For a local HTTP server, set `VYNIX_MCP_MODE=http`, confirm the configured host
and port, and check the `/health` endpoint. Use the stdio examples above for
clients that do not support Streamable HTTP.

## Before opening an issue

Run the repository checks and include the client name, operating system, the
sanitized config shape, and the stderr output. Never include an API token.

```bash
npm run check
```
