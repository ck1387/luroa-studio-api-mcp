# AGENTS.md — Automated AI Video & Image Pipeline for Codex & Autonomous Agents

Unlimited AI video & image generator on paid plans: print-sharp pictures and videos that come back with their own sound, and no counter ticking while you work.

Use this file to operate Luroa AI's production **Streamable HTTP MCP server** (`https://luroa.ai/api/mcp`) and **REST API v1** (`https://luroa.ai/api/v1/*`) from **OpenAI Codex CLI**, **Codex Cloud**, **Cursor**, or custom agent runners.

## Register Luroa MCP in Codex

```toml
# ~/.codex/config.toml
[mcp_servers.luroa]
url = "https://luroa.ai/api/mcp"
bearer_token_env_var = "LUROA_API_KEY"
```

Or run the zero-dependency local stdio bridge included in this repo:

```bash
LUROA_API_KEY=sk-YOUR_KEY node bin/luroa-mcp-bridge.mjs
```

## Available Production MCP Tools (9)

- `account_status` — inspect active tier, parallel video slots, batch queue cap, and full-speed meter.
- `get_upload_url` — request a presigned R2 PUT URL for local JPG/PNG/WebP reference images (≤ 10 MB; inputs expire in 3 days).
- `generate_image` — render 1K/2K/4K stills (`gpt-image-2-6`) or edit/combine 1–4 photos (`gpt-image-2-5`).
- `generate_video` — render 4–15s native-audio clips (`minimax-h3`, 480p/768p, 8 aspect ratios, `audio_mode: sound | ambient | silent`, `image_url`, `end_image_url`, `reference_image_urls`, `first_frame_lock`, `prompt_optimization`, `queue_if_busy: true`).
- `check_status` — poll any `run_id` until clean unwatermarked CDN URLs are ready (expire in 14 days; download locally).
- `list_runs` — browse paginated library runs filtered by `media_type` / `status`.
- `delete_run` — hide completed or failed scratch runs from library history.
- `get_batch` — monitor active queued/running video slots.
- `cancel_batch_run` — cancel a queued clip before rendering begins.

## End-to-End Automated Pipeline Runner

Validate any multi-shot storyboard JSON without spending queue slots:

```bash
node templates/automated-video-pipeline/pipeline.mjs \
  --storyboard templates/automated-video-pipeline/storyboard.example.json \
  --dry-run
```

Run live with `LUROA_API_KEY=sk-...` (submits character anchor image → queues all video shots with `queue_if_busy: true` → polls until `success` → downloads MP4 clips → writes `concat.txt` + exact FFmpeg assembly command):

```bash
LUROA_API_KEY=sk-YOUR_KEY node templates/automated-video-pipeline/pipeline.mjs \
  --storyboard templates/automated-video-pipeline/storyboard.example.json \
  --out ./out/episode-01
```

## Verification Before Any Edit

```bash
npm test
```

## Canonical References

- MCP & API Guide: https://luroa.ai/mcp
- Interactive REST API Reference: https://luroa.ai/api-reference
- OpenAPI 3.1 Spec: https://luroa.ai/api/v1/openapi.json
- MCP Server Card: https://luroa.ai/.well-known/mcp-server-card.json
