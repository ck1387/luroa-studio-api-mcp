#!/usr/bin/env node
/**
 * Luroa AI Studio — Automated Multi-Shot Video Pipeline Template
 * Designed for Claude Code, Cowork, Codex, and CI creative automation.
 *
 * Flow:
 *   1. Inspect account capacity (GET /api/v1/account)
 *   2. Render consistent character/scene anchor still (POST /api/v1/images)
 *   3. Queue all video shots with native sound (POST /api/v1/videos, queue_if_busy: true)
 *   4. Poll runs until success (GET /api/v1/runs/{id})
 *   5. Download clean MP4s locally and emit FFmpeg concat manifest + command
 *
 * Zero external dependencies (Node 18+).
 * Guide: https://luroa.ai/mcp · OpenAPI 3.1: https://luroa.ai/api/v1/openapi.json
 */
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const out = { storyboard: '', outDir: './out/luroa-pipeline', dryRun: false, pollMs: 6000 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--storyboard' && argv[i + 1]) out.storyboard = argv[++i];
    else if (a === '--out' && argv[i + 1]) out.outDir = argv[++i];
    else if (a === '--poll-ms' && argv[i + 1]) out.pollMs = Math.max(2000, Number(argv[++i]) || 6000);
    else if (a === '--dry-run') out.dryRun = true;
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (!args.storyboard) {
  console.error('Usage: node pipeline.mjs --storyboard <storyboard.json> [--out ./out/ep01] [--dry-run]');
  process.exit(2);
}

const spec = JSON.parse(fs.readFileSync(path.resolve(args.storyboard), 'utf8'));
const rawBase = process.env.LUROA_BASE_URL || 'https://luroa.ai';
const BASE = rawBase.endsWith('/') ? rawBase.slice(0, -1) : rawBase;
const API_KEY = process.env.LUROA_API_KEY || '';

if (!Array.isArray(spec.shots) || spec.shots.length === 0) {
  console.error('Storyboard must include a non-empty "shots" array.');
  process.exit(2);
}

const plan = {
  mode: args.dryRun ? 'dry-run' : 'live',
  title: spec.title || 'Untitled Luroa Pipeline',
  endpoint: `${BASE}/api/mcp`,
  rest_base: `${BASE}/api/v1`,
  out_dir: args.outDir,
  character_anchor: spec.character_anchor || null,
  shots: spec.shots.map((s, idx) => ({
    id: s.id || `shot-${String(idx + 1).padStart(2, '0')}`,
    model: s.model || 'minimax-h3',
    duration: s.duration ?? 5,
    resolution: s.resolution || spec.resolution || '768p',
    aspect_ratio: s.aspect_ratio || spec.aspect_ratio || '9:16',
    audio_mode: s.audio_mode || 'sound',
    use_character_anchor: Boolean(s.use_character_anchor),
    queue_if_busy: true,
    prompt: s.prompt,
  })),
  ffmpeg_concat_cmd: `ffmpeg -y -f concat -safe 0 -i "${path.join(args.outDir, 'concat.txt')}" -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart "${path.join(args.outDir, 'final.mp4')}"`,
};

if (args.dryRun) {
  console.log(JSON.stringify(plan, null, 2));
  process.exit(0);
}

if (!API_KEY) {
  console.error('Missing LUROA_API_KEY (create a personal sk-... key at https://luroa.ai/settings/apikeys).');
  process.exit(1);
}

async function api(method, apiPath, body) {
  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${API_KEY}`,
    'User-Agent': 'luroa-pipeline-template/1.2.0',
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${apiPath}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let data = text;
  try { data = JSON.parse(text); } catch {}
  if (!res.ok) throw new Error(`${method} ${apiPath} -> HTTP ${res.status}: ${text.slice(0, 300)}`);
  return data;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitRun(runId) {
  while (true) {
    const st = await api('GET', `/api/v1/runs/${encodeURIComponent(runId)}`);
    if (st.status === 'success') return st;
    if (st.status === 'failed' || st.status === 'canceled') {
      throw new Error(`Run ${runId} ended with status=${st.status}: ${st.error_message || 'unknown error'}`);
    }
    await sleep(args.pollMs);
  }
}

fs.mkdirSync(args.outDir, { recursive: true });
const account = await api('GET', '/api/v1/account');
console.log(`Account plan=${account.plan} slots=${account.max_concurrent} batch_cap=${account.batch_queue_cap}`);

let anchorUrl = '';
if (plan.character_anchor) {
  const imgRun = await api('POST', '/api/v1/images', {
    prompt: plan.character_anchor.prompt,
    model: plan.character_anchor.model || 'gpt-image-2-6',
    resolution: plan.character_anchor.resolution || '2K',
    aspect_ratio: plan.character_anchor.aspect_ratio || spec.aspect_ratio || '9:16',
    count: 1,
  });
  console.log(`Anchor image queued: ${imgRun.id}`);
  const imgDone = await waitRun(imgRun.id);
  anchorUrl = imgDone.result_url || (imgDone.images && imgDone.images[0]) || '';
  console.log(`Anchor image ready: ${anchorUrl}`);
}

const submitted = [];
for (const shot of plan.shots) {
  const payload = {
    prompt: shot.prompt,
    model: shot.model,
    duration: shot.duration,
    resolution: shot.resolution,
    aspect_ratio: shot.aspect_ratio,
    audio_mode: shot.audio_mode,
    queue_if_busy: true,
  };
  if (shot.use_character_anchor && anchorUrl) payload.image_url = anchorUrl;
  const run = await api('POST', '/api/v1/videos', payload);
  console.log(`Video ${shot.id} submitted: ${run.id} (status=${run.status}, batched=${run.batched})`);
  submitted.push({ shot, runId: run.id });
}

const clipFiles = [];
for (const item of submitted) {
  const done = await waitRun(item.runId);
  const mp4Url = done.result_url || (done.videos && done.videos[0]);
  if (!mp4Url) throw new Error(`No video URL returned for ${item.runId}`);
  const outFile = path.resolve(args.outDir, `${item.shot.id}.mp4`);
  const dl = await fetch(mp4Url);
  if (!dl.ok) throw new Error(`Download failed for ${mp4Url}: HTTP ${dl.status}`);
  fs.writeFileSync(outFile, Buffer.from(await dl.arrayBuffer()));
  clipFiles.push(outFile);
  console.log(`Saved ${outFile}`);
}

const concatLines = clipFiles.map((f) => `file '${f.replaceAll("'", "'\\''")}'`).join('\n') + '\n';
fs.writeFileSync(path.join(args.outDir, 'concat.txt'), concatLines);
console.log('\nAll clips downloaded. Stitch locally with FFmpeg:\n' + plan.ffmpeg_concat_cmd);
