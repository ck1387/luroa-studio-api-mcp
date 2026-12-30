#!/usr/bin/env node
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const rawBase = process.env.LUROA_BASE_URL || 'https://luroa.ai';
const BASE = rawBase.endsWith('/') ? rawBase.slice(0, -1) : rawBase;
const MCP_ENDPOINT = `${BASE}/api/mcp`;

// 1. Static guard: ensure no legacy BFF paths remain in sdks/
const legacyPatterns = [
  '/api/ai/generate',
  '/api/ai/query',
  '/api/storage/presign-image',
  '/api/user/get-user-credits',
];
for (const rel of ['sdks/python/luroa.py', 'sdks/typescript/luroa.ts', 'sdks/shell/luroa.sh']) {
  const src = fs.readFileSync(path.resolve(rel), 'utf8');
  for (const pat of legacyPatterns) {
    assert.ok(!src.includes(pat), `Legacy endpoint ${pat} still present in ${rel}`);
  }
}
console.log('PASS [1/7]: Zero legacy BFF endpoints remain in Python, TypeScript, and Shell SDKs');

// 2. Live public REST API v1 catalog (GET /api/v1/models) & OpenAPI 3.1 (/api/v1/openapi.json)
const modelsRes = await fetch(`${BASE}/api/v1/models`, {
  headers: { Accept: 'application/json', 'User-Agent': 'luroa-smoke-test/1.1' },
});
assert.equal(modelsRes.status, 200, `Expected 200 from /api/v1/models, got ${modelsRes.status}`);
const modelsBody = await modelsRes.json();
const modelIds = (modelsBody?.models || []).map((m) => m.id);
for (const reqModel of ['gpt-image-2-6', 'gpt-image-2-5', 'minimax-h3']) {
  assert.ok(modelIds.includes(reqModel), `Missing expected model in /api/v1/models: ${reqModel}`);
}

const specRes = await fetch(`${BASE}/api/v1/openapi.json`, {
  headers: { Accept: 'application/json', 'User-Agent': 'luroa-smoke-test/1.1' },
});
assert.equal(specRes.status, 200, `Expected 200 from /api/v1/openapi.json, got ${specRes.status}`);
const specBody = await specRes.json();
assert.equal(specBody.openapi, '3.1.0', `Expected OpenAPI 3.1.0, got ${specBody.openapi}`);
for (const p of ['/api/v1/models', '/api/v1/account', '/api/v1/images', '/api/v1/videos', '/api/v1/runs/{id}', '/api/v1/batch', '/api/v1/uploads/presign', '/api/v1/uploads/inline']) {
  assert.ok(specBody.paths?.[p], `Missing path ${p} in /api/v1/openapi.json`);
}
console.log(`PASS [2/7]: Live /api/v1/models (${modelIds.join(', ')}) and OpenAPI ${specBody.openapi} verified`);

// 3. Live REST API v1 auth-guard verification (GET /api/v1/account with invalid Bearer key)
const acctRes = await fetch(`${BASE}/api/v1/account`, {
  headers: {
    Accept: 'application/json',
    Authorization: 'Bearer sk-invalid-smoke-test-token',
    'User-Agent': 'luroa-smoke-test/1.1',
  },
});
assert.equal(acctRes.status, 401, `Expected 401 from /api/v1/account for invalid key, got ${acctRes.status}`);
console.log(`PASS [3/7]: Live /api/v1/account refused invalid Bearer key cleanly (HTTP ${acctRes.status})`);

// 4. Live public MCP discovery (tools/list) + invalid Bearer refusal on tools/call
const res = await fetch(MCP_ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'User-Agent': 'luroa-smoke-test/1.1' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
});
assert.equal(res.status, 200, `Expected 200 from /api/mcp tools/list, got ${res.status}`);
const body = await res.json();
const names = (body?.result?.tools || []).map((t) => t.name);
for (const reqTool of [
  'generate_image',
  'generate_video',
  'check_status',
  'list_runs',
  'delete_run',
  'get_batch',
  'cancel_batch_run',
  'get_upload_url',
  'account_status',
]) {
  assert.ok(names.includes(reqTool), `Missing expected MCP tool: ${reqTool}`);
}
const authRes = await fetch(MCP_ENDPOINT, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: 'Bearer sk-invalid-smoke-test-token',
  },
  body: JSON.stringify({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: { name: 'account_status', arguments: {} },
  }),
});
const authText = await authRes.text();
const authLower = authText.toLowerCase();
assert.ok(
  authRes.status === 401
    || authLower.includes('invalid')
    || authLower.includes('unauthorized')
    || authLower.includes('api key')
    || authLower.includes('plan_required'),
  `Expected auth refusal for invalid key on /api/mcp, got HTTP ${authRes.status}: ${authText.slice(0, 200)}`,
);
console.log(`PASS [4/8]: Live /api/mcp tools/list (${names.length} tools) and auth guard verified`);

// 5. Local mock server verifying every SDK method hits canonical /api/v1/* routes
const recorded = [];
const server = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (chunk) => { raw += chunk; });
  req.on('end', () => {
    const parsed = raw ? JSON.parse(raw) : null;
    recorded.push({ method: req.method, url: req.url, auth: req.headers.authorization || null, body: parsed });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, echo: { method: req.method, url: req.url } }));
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const mockBase = `http://127.0.0.1:${server.address().port}`;

try {
  // 5a. Python stdlib SDK: live discovery + full /api/v1/* contract against mock server
  const { stdout: pyLiveOut } = await execFileAsync(
    'python3',
    [
      '-c',
      `import json, sys; sys.path.insert(0, "sdks/python"); from luroa import LuroaClient
c = LuroaClient(base_url=${JSON.stringify(BASE)})
m = c.list_models()
t = c.list_mcp_tools()
print(json.dumps({"models": [x["id"] for x in m["models"]], "tools": len(t["result"]["tools"])}))`,
    ],
    { encoding: 'utf8' },
  );
  const pyLiveData = JSON.parse(pyLiveOut.trim());
  assert.equal(pyLiveData.models.length, 3);
  assert.equal(pyLiveData.tools, 9);

  await execFileAsync(
    'python3',
    [
      '-c',
      `import sys; sys.path.insert(0, "sdks/python"); from luroa import LuroaClient
c = LuroaClient("sk-test", base_url=${JSON.stringify(mockBase)})
c.get_account()
c.account_status()
c.generate_image("ceramic vase", model="gpt-image-2-6", resolution="4K", aspect_ratio="16:9", count=2, output_format="png")
c.generate_video("rain on glass", duration=8, resolution="768p", aspect_ratio="9:16", queue_if_busy=True)
c.list_runs(media_type="video", limit=5, page=2)
c.get_run("run-123")
c.query_run("run-123")
c.delete_run("run-123")
c.get_batch("batch-abc")
c.cancel_batch_run("run-999")
c.presign_upload("image/png", 12345)
c.inline_upload("data:image/png;base64,AAAAAAAAAAAAAAAA")`,
    ],
    { encoding: 'utf8' },
  );
  const pyRoutes = recorded.map((r) => `${r.method} ${r.url}`);
  assert.deepEqual(pyRoutes, [
    'GET /api/v1/account',
    'GET /api/v1/account',
    'POST /api/v1/images',
    'POST /api/v1/videos',
    'GET /api/v1/runs?media_type=video&limit=5&page=2',
    'GET /api/v1/runs/run-123',
    'GET /api/v1/runs/run-123',
    'DELETE /api/v1/runs/run-123',
    'GET /api/v1/batch?batch_id=batch-abc',
    'DELETE /api/v1/batch/run-999',
    'POST /api/v1/uploads/presign',
    'POST /api/v1/uploads/inline',
  ]);
  assert.equal(recorded[2].body.output_format, 'png');
  assert.equal(recorded[3].body.queue_if_busy, true);
  console.log('PASS [5/7]: Python stdlib SDK live discovery + all 12 /api/v1/* calls verified');

  // 6. TypeScript SDK: live discovery + full /api/v1/* contract against mock server
  recorded.length = 0;
  const { LuroaClient } = await import('../sdks/typescript/luroa.ts');
  const liveTs = new LuroaClient('', BASE);
  const tsModels = await liveTs.listModels();
  assert.equal(tsModels.models.length, 3);
  const tsTools = await liveTs.listMcpTools();
  assert.equal(tsTools.result.tools.length, 9);

  const mockTs = new LuroaClient('sk-test', mockBase);
  await mockTs.getAccount();
  await mockTs.accountStatus();
  await mockTs.generateImage({ prompt: 'vase', resolution: '2K', count: 1, output_format: 'webp' });
  await mockTs.generateVideo({ prompt: 'rain', duration: 6, batch: true });
  await mockTs.listRuns({ media_type: 'image', limit: 3 });
  await mockTs.getRun('run-ts-1');
  await mockTs.queryRun('run-ts-1');
  await mockTs.deleteRun('run-ts-1');
  await mockTs.getBatch();
  await mockTs.cancelBatchRun('run-ts-2');
  await mockTs.presignUpload('image/jpeg', 4096);
  await mockTs.presignImageUpload('image/webp', 8192);
  await mockTs.inlineUpload('data:image/png;base64,AAAAAAAAAAAAAAAA');
  const tsRoutes = recorded.map((r) => `${r.method} ${r.url}`);
  assert.deepEqual(tsRoutes, [
    'GET /api/v1/account',
    'GET /api/v1/account',
    'POST /api/v1/images',
    'POST /api/v1/videos',
    'GET /api/v1/runs?media_type=image&limit=3',
    'GET /api/v1/runs/run-ts-1',
    'GET /api/v1/runs/run-ts-1',
    'DELETE /api/v1/runs/run-ts-1',
    'GET /api/v1/batch',
    'DELETE /api/v1/batch/run-ts-2',
    'POST /api/v1/uploads/presign',
    'POST /api/v1/uploads/presign',
    'POST /api/v1/uploads/inline',
  ]);
  assert.equal(recorded[3].body.queue_if_busy, true);
  console.log('PASS [6/7]: TypeScript SDK live discovery + all 13 /api/v1/* calls verified');

  // 7. Shell CLI: syntax check + live models/tools + mock /api/v1/* calls
  await execFileAsync('bash', ['-n', 'sdks/shell/luroa.sh']);
  const { stdout: shModelsRaw } = await execFileAsync('bash', ['sdks/shell/luroa.sh', 'models'], {
    env: { ...process.env, LUROA_BASE_URL: BASE },
    encoding: 'utf8',
  });
  const shModels = JSON.parse(shModelsRaw);
  assert.equal(shModels.models.length, 3);
  const { stdout: shToolsRaw } = await execFileAsync('bash', ['sdks/shell/luroa.sh', 'tools'], {
    env: { ...process.env, LUROA_BASE_URL: BASE },
    encoding: 'utf8',
  });
  const shTools = JSON.parse(shToolsRaw);
  assert.equal(shTools.result.tools.length, 9);

  recorded.length = 0;
  const shEnv = { ...process.env, LUROA_BASE_URL: mockBase, LUROA_API_KEY: 'sk-test' };
  await execFileAsync('bash', ['sdks/shell/luroa.sh', 'status'], { env: shEnv, encoding: 'utf8' });
  await execFileAsync('bash', ['sdks/shell/luroa.sh', 'image', 'hello world', '2K', '1:1'], { env: shEnv, encoding: 'utf8' });
  await execFileAsync('bash', ['sdks/shell/luroa.sh', 'video', 'rain scene', '768p', '16:9', '5'], { env: shEnv, encoding: 'utf8' });
  await execFileAsync('bash', ['sdks/shell/luroa.sh', 'run', 'run-sh-1'], { env: shEnv, encoding: 'utf8' });
  await execFileAsync('bash', ['sdks/shell/luroa.sh', 'runs', '5'], { env: shEnv, encoding: 'utf8' });
  await execFileAsync('bash', ['sdks/shell/luroa.sh', 'batch'], { env: shEnv, encoding: 'utf8' });
  await execFileAsync('bash', ['sdks/shell/luroa.sh', 'presign', 'image/png', '2048'], { env: shEnv, encoding: 'utf8' });
  const shRoutes = recorded.map((r) => `${r.method} ${r.url}`);
  assert.deepEqual(shRoutes, [
    'GET /api/v1/account',
    'POST /api/v1/images',
    'POST /api/v1/videos',
    'GET /api/v1/runs/run-sh-1',
    'GET /api/v1/runs?limit=5',
    'GET /api/v1/batch',
    'POST /api/v1/uploads/presign',
  ]);
  console.log('PASS [7/8]: Shell CLI syntax + live models/tools + all 7 /api/v1/* calls verified');

  // 8. Claude Code / Codex automated video pipeline template dry-run verification
  const { stdout: pipeOut } = await execFileAsync(
    'node',
    ['templates/automated-video-pipeline/pipeline.mjs', '--storyboard', 'templates/automated-video-pipeline/storyboard.example.json', '--dry-run'],
    { encoding: 'utf8' },
  );
  const pipePlan = JSON.parse(pipeOut);
  assert.equal(pipePlan.mode, 'dry-run');
  assert.equal(pipePlan.shots.length, 3);
  assert.equal(pipePlan.endpoint, 'https://luroa.ai/api/mcp');
  console.log('PASS [8/8]: Claude Code & Codex automated video pipeline template dry-run verified');
} finally {
  server.close();
}
