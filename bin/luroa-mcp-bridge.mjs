#!/usr/bin/env node
/**
 * Luroa AI Studio — Zero-Dependency Stdio-to-Streamable-HTTP MCP Bridge
 *
 * Bridges any local stdio MCP host (Claude Desktop, Claude Code, Cursor, Codex,
 * Windsurf, Antigravity) to Luroa's hosted Streamable HTTP MCP server at
 * https://luroa.ai/api/mcp using your personal Bearer sk-... API key.
 *
 * Discovery (initialize, ping, tools/list) works without a key.
 * All 9 production tools (generate_image, generate_video, check_status,
 * list_runs, delete_run, get_batch, cancel_batch_run, get_upload_url,
 * account_status) require LUROA_API_KEY=sk-... (active paid plan).
 */
import readline from 'node:readline';

const ENDPOINT = process.env.LUROA_MCP_URL || 'https://luroa.ai/api/mcp';
const API_KEY = process.env.LUROA_API_KEY || '';

async function forwardJsonRpc(payload) {
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': 'luroa-studio-api-mcp/1.2.0',
  };
  if (API_KEY) headers['Authorization'] = `Bearer ${API_KEY}`;

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return {
      jsonrpc: '2.0',
      id: payload?.id ?? null,
      error: { code: -32000, message: `HTTP ${res.status}: ${text.slice(0, 300)}` },
    };
  }
}

if (process.argv.includes('--probe')) {
  const res = await forwardJsonRpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  console.log(JSON.stringify(res, null, 2));
  process.exit(res?.result?.tools ? 0 : 1);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of rl) {
  const trimmed = line.trim();
  if (!trimmed) continue;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    continue;
  }
  if (msg.method && msg.id === undefined) continue; // notification
  const resp = await forwardJsonRpc(msg);
  process.stdout.write(JSON.stringify(resp) + '\n');
}
