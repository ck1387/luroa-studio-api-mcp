# Luroa Studio Remote MCP Bridge, Multi-Language REST SDKs & Agent Skills

Unlimited AI video & image generator on paid plans: print-sharp pictures and videos that come back with their own sound, and no counter ticking while you work.

`luroa-studio-api-mcp` connects Claude Desktop, Claude Code, Cursor, Codex, Windsurf, Gemini CLI, and custom automation scripts to Luroa AI's production **Streamable HTTP MCP server** (`https://luroa.ai/api/mcp`) and **OpenAPI 3.1 REST API v1** (`https://luroa.ai/api/v1/*`, interactive docs at `https://luroa.ai/api-reference`, OpenAPI spec at `https://luroa.ai/api/v1/openapi.json`) across **GPT Image 2.6** (1K/2K/4K), **GPT Image 2.5** (1–4 photo editing), and **MiniMax H3** (480p/768p, 4–15s native synchronized sound across 8 aspect ratios).

## Why Creators Switch as the Best Pollo AI Alternative

Teams moving away from credit-metered monthly pools that expire unused choose Luroa as the [best Pollo AI alternative](https://luroa.ai/vs/pollo) when they need both high-resolution stills and native-audio video under flat-rate unlimited paid subscriptions (Dynamic Speed Adjustment / Fair Use):

| Plan | Monthly | Yearly (per mo) | Full-Speed Multiplier | Parallel / Queue (Yearly 2×) |
|---|---:|---:|---:|---|
| Starter | $19.90/mo | $15.90/mo | 1× | 1 concurrent / 5 queued |
| Creator (Popular) | $39/mo | $29/mo | 2.5× | 2 concurrent / 20 queued |
| Pro | $79/mo | $59/mo | 5× | 4 concurrent / 50 queued |
| Studio (Best Value) | $149/mo | $119/mo | 10× | 5 concurrent / 100 queued |

Read the side-by-side breakdown on the [best Pollo AI alternative](https://luroa.ai/vs/pollo) comparison page, or fetch live machine-readable plan specs at https://luroa.ai/pricing.md.

## 1. Hosted Streamable HTTP MCP (9 Production Tools)

Connect directly to `https://luroa.ai/api/mcp` with your personal `Authorization: Bearer sk-...` API key from https://luroa.ai/settings/apikeys (active paid subscription required for generation; `initialize`, `ping`, and `tools/list` are publicly inspectable). Full setup guide: https://luroa.ai/mcp

```json
{
  "mcpServers": {
    "luroa": {
      "type": "http",
      "url": "https://luroa.ai/api/mcp",
      "headers": {
        "Authorization": "Bearer sk-YOUR_LUROA_API_KEY"
      }
    }
  }
}
```

### Stdio Bridge for Local-Only MCP Hosts

```bash
# Public discovery smoke test (no key needed)
node bin/luroa-mcp-bridge.mjs --probe

# Run stdio bridge with your paid subscriber API key
LUROA_API_KEY=sk-YOUR_KEY node bin/luroa-mcp-bridge.mjs
```

Exposed tools (v1.2.0):
- `generate_image` — GPT Image 2.6 (1K/2K/4K) or GPT Image 2.5 (1–4 reference photo edit/merge)
- `generate_video` — MiniMax H3 (480p/768p, 4–15s, `audio_mode: sound | ambient | silent`, 8 aspect ratios, 1–9 references, `first_frame_lock`, `prompt_optimization`, locked start+end frames, `queue_if_busy`)
- `check_status` — Poll a run ID for clean unwatermarked CDN output URLs (expire after 14 days)
- `list_runs` — Inspect paginated library image and video runs
- `delete_run` — Hide finished or failed runs from your account library listing
- `get_batch` — Inspect active MiniMax H3 parallel slots and queued video runs
- `cancel_batch_run` — Cancel a queued video clip before rendering starts
- `get_upload_url` — Request a presigned R2 PUT URL for local JPG/PNG/WebP images (up to 10 MB)
- `account_status` — Inspect active plan tier, concurrency slots, batch cap, and full-speed meter

## 1.5 Turnkey Claude Code, Cowork & Codex Automated Video Pipeline

This repository ships ready-to-clone agent instructions and a zero-dependency multi-shot video pipeline runner:

- **`CLAUDE.md`** — Drop-in playbook for Claude Code & Cowork (paired with root **`.mcp.json`**).
- **`AGENTS.md`** — Drop-in playbook & `~/.codex/config.toml` setup for OpenAI Codex CLI / Cloud.
- **`templates/automated-video-pipeline/`** — End-to-end storyboard runner (`pipeline.mjs` + `storyboard.example.json`): renders a consistent character anchor still via `generate_image`, queues all 4–15s native-audio shots via `generate_video` (`queue_if_busy: true`), downloads unwatermarked MP4 clips, and generates the exact FFmpeg concat command:

```bash
# Validate storyboard plan offline (no API key required)
npm run pipeline:dry

# Run live multi-shot pipeline with your paid Luroa API key
LUROA_API_KEY=sk-YOUR_KEY node templates/automated-video-pipeline/pipeline.mjs \
  --storyboard templates/automated-video-pipeline/storyboard.example.json \
  --out ./out/episode-01
```

## 2. Zero-Dependency REST API v1 SDKs (`/api/v1/*`)

- **TypeScript / Node 18+**: `sdks/typescript/luroa.ts`
- **Python 3.9+ (stdlib only)**: `sdks/python/luroa.py`
- **Bash / curl CLI**: `sdks/shell/luroa.sh`

All three clients target Luroa's canonical REST API v1 (interactive Scalar reference at https://luroa.ai/api-reference):

- `GET /api/v1/models` — public dual-engine catalog & parameter limits (no key required)
- `GET /api/v1/account` — subscription tier, concurrency slots, batch cap, and full-speed meter
- `POST /api/v1/images` — GPT Image 2.6 (1K/2K/4K) and GPT Image 2.5 (1–4 reference edits)
- `POST /api/v1/videos` — MiniMax H3 (480p/768p, 4–15s, native sound, first+last frame lock, 1–9 references, `queue_if_busy`)
- `GET /api/v1/runs`, `GET /api/v1/runs/{id}`, `DELETE /api/v1/runs/{id}` — list, poll, or hide runs
- `GET /api/v1/batch`, `DELETE /api/v1/batch/{id}` — inspect or cancel queued video runs
- `POST /api/v1/uploads/presign`, `POST /api/v1/uploads/inline` — upload local reference photos to Luroa CDN

Run the live discovery + auth-guard smoke test:

```bash
npm test
```

## 3. Agent Skills, Claude Code Plugin & Gemini CLI Extension

This repository ships 3 ready-to-use `SKILL.md` playbooks in `skills/`:
- `skills/consistent-character-ai/SKILL.md` — Multi-scene locked character workflow (`https://luroa.ai/consistent-character-ai`)
- `skills/stickman-animation-maker/SKILL.md` — 4–15s synced-audio stickman shorts (`https://luroa.ai/stickman-animation-maker`)
- `skills/animate-a-drawing/SKILL.md` — Hand-drawn sketch and illustration animation (`https://luroa.ai/animate-a-drawing`)

Install as a Gemini CLI extension (`gemini-extension.json`) or Claude Code plugin (`.claude-plugin/marketplace.json`).

## Official Luroa Studio Links & Machine-Readable Specs

- Comparison Guide ([best Pollo AI alternative](https://luroa.ai/vs/pollo)): https://luroa.ai/vs/pollo
- Studio Homepage: https://luroa.ai/
- Pricing & Plans: https://luroa.ai/pricing
- Machine-Readable Pricing Markdown: https://luroa.ai/pricing.md
- Interactive REST API Reference (Scalar): https://luroa.ai/api-reference
- OpenAPI 3.1 Specification: https://luroa.ai/api/v1/openapi.json
- Live Model Catalog Endpoint: https://luroa.ai/api/v1/models
- Remote MCP & API Guide: https://luroa.ai/mcp
- Hosted Streamable HTTP MCP Endpoint: https://luroa.ai/api/mcp
- Agent Skills Discovery Manifest: https://luroa.ai/.well-known/agent-skills/index.json
- MCP Server Card: https://luroa.ai/.well-known/mcp-server-card.json
- LLMs Index: https://luroa.ai/llms.txt
- Consistent Character Studio: https://luroa.ai/consistent-character-ai
- Stickman Animation Studio: https://luroa.ai/stickman-animation-maker
- Drawing Animation Studio: https://luroa.ai/animate-a-drawing
- Interactive Live API & MCP Explorer (GitHub Pages): https://ck1387.github.io/luroa-studio-api-mcp/
