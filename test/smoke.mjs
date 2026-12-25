#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const ENDPOINT = 'https://luroa.ai/api/mcp';

// 1. Live public MCP discovery (tools/list)
const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'User-Agent': 'luroa-smoke-test/1.0' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
});
assert.equal(res.status, 200, `Expected 200 from /api/mcp tools/list, got ${res.status}`);
const body = await res.json();
const names = (body?.result?.tools || []).map((t) => t.name);
for (const reqTool of ['generate_image', 'generate_video', 'check_status', 'list_runs', 'get_upload_url', 'account_status']) {
  assert.ok(names.includes(reqTool), `Missing expected MCP tool: ${reqTool}`);
}
console.log(`PASS [1/3]: Live /api/mcp tools/list returned ${names.length} tools (${names.join(', ')})`);

// 2. Live auth-guard verification (invalid Bearer token must be rejected on tools/call)
const authRes = await fetch(ENDPOINT, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer sk-invalid-smoke-test-token',
  },
  body: JSON.stringify({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: { name: 'account_status', arguments: {} },
  }),
});
const authText = await authRes.text();
assert.ok(authRes.status === 401 || /invalid|unauthorized|api key|plan_required/i.test(authText),
  `Expected auth refusal for invalid key, got HTTP ${authRes.status}: ${authText.slice(0, 200)}`);
console.log(`PASS [2/3]: Invalid Bearer key refused cleanly (HTTP ${authRes.status})`);

// 3. Python stdlib SDK live discovery check
const pyOut = execFileSync('python3', [
  '-c',
  'import sys; sys.path.insert(0, "sdks/python"); from luroa import LuroaClient; d = LuroaClient().list_mcp_tools(); print(len(d["result"]["tools"]))'
], { encoding: 'utf8' }).trim();
assert.equal(Number(pyOut), 6, `Expected 6 tools from Python SDK, got ${pyOut}`);
console.log(`PASS [3/3]: Python stdlib SDK live discovery returned ${pyOut} tools`);
