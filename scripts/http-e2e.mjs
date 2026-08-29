// End-to-end integration test for the streamable HTTP transport (gh #2).
//
// Boots the built server in streamable-http mode on a temporary port and
// verifies the MCP lifecycle over the wire: initialize succeeds and the
// tools/list response contains the expected tool surface. Runs in CI via
// `npm run check` -> `npm run e2e:http`.
//
// Run with: node scripts/http-e2e.mjs   (after `npm run build`)
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const here = dirname(fileURLToPath(import.meta.url));
const entry = resolve(here, '..', 'dist', 'index.js');

let pass = 0;
let fail = 0;
function assert(label, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`);
  ok ? pass++ : fail++;
}

function freePort() {
  return new Promise((resolvePort, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolvePort(port));
    });
  });
}

async function waitForHealth(url, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // Server not up yet.
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  return false;
}

function killTree(child) {
  if (child.exitCode !== null) return;
  child.kill('SIGTERM');
  // Give the server a moment to exit, then force-kill.
  setTimeout(() => {
    if (child.exitCode === null) child.kill('SIGKILL');
  }, 1500).unref();
}

assert('server binary exists (run `npm run build` first)', existsSync(entry));

const port = await freePort();
const host = '127.0.0.1';
const baseUrl = `http://${host}:${port}`;
const mcpUrl = new URL(`${baseUrl}/mcp`);

const child = spawn('node', [entry], {
  env: {
    ...process.env,
    VYNIX_MCP_MODE: 'streamable-http',
    VYNIX_MCP_HOST: host,
    VYNIX_MCP_PORT: String(port),
    VYNIX_API_TOKEN: 'dummy-token-for-e2e',
    // Listing capabilities makes no API calls; this keeps the e2e hermetic.
    VYNIX_API_URL: 'http://127.0.0.1:9',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let serverOutput = '';
child.stdout.on('data', (chunk) => (serverOutput += chunk));
child.stderr.on('data', (chunk) => (serverOutput += chunk));

let client = null;
let transport = null;
try {
  const healthy = await waitForHealth(`${baseUrl}/health`);
  assert(
    'server boots in streamable-http mode and /health responds',
    healthy,
    healthy ? '' : `no /health response at ${baseUrl}/health; server output:\n${serverOutput}`,
  );
  if (!healthy) {
    throw new Error('server did not become healthy; skipping protocol assertions');
  }

  transport = new StreamableHTTPClientTransport(mcpUrl, {
    requestInit: {
      headers: { Authorization: 'Bearer dummy-token-for-e2e' },
    },
  });
  client = new Client({ name: 'vynix-http-e2e', version: '0.0.0' });
  await client.connect(transport);

  const version = client.getServerVersion();
  assert(
    'initialize completes over streamable HTTP and reports a server version',
    version && typeof version.name === 'string' && version.name.length > 0,
    version ? `server ${version.name} v${version.version}` : 'no server version reported',
  );

  const { tools } = await client.listTools();
  const byName = new Map(tools.map((tool) => [tool.name, tool]));
  assert('tools/list returns a non-empty tool list', tools.length > 0, `${tools.length} tools`);
  for (const expected of ['list_projects', 'list_annotations', 'get_annotation']) {
    assert(`tool present over HTTP: ${expected}`, byName.has(expected));
  }

  await client.close();
  client = null;
} catch (error) {
  console.error(`E2E ERROR: ${error instanceof Error ? error.message : String(error)}`);
  if (serverOutput) console.error(`--- server output ---\n${serverOutput}`);
  fail += 1;
} finally {
  if (client) {
    try {
      await client.close();
    } catch {
      // Best-effort close.
    }
  }
  killTree(child);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
