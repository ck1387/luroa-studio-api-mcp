# CLAUDE.md — Automated AI Video & Image Pipeline for Claude Code / Cowork

Unlimited AI video & image generator on paid plans: print-sharp pictures and videos that come back with their own sound, and no counter ticking while you work.

This repository is a turnkey starter workspace for running multi-shot AI image and native-audio video pipelines directly from **Claude Code** or **Cowork** using Luroa's hosted Streamable HTTP MCP server (`https://luroa.ai/api/mcp`, 9 tools) and REST API v1 (`https://luroa.ai/api/v1/*`).

## Setup

1. Create a personal API key (`sk-...`) at https://luroa.ai/settings/apikeys (active paid Luroa plan required).
2. Export `LUROA_API_KEY=sk-...` in your shell.
3. Claude Code reads `.mcp.json` at the repo root automatically and connects to `https://luroa.ai/api/mcp` over Streamable HTTP.

## Standard Autonomous Video Production Loop

When asked to produce a multi-shot video (YouTube Shorts, micro-drama, explainer, documentary, or product reel):

1. **Inspect capacity first**: Call `account_status` to check parallel slots (`max_concurrent`), batch queue cap (`batch_queue_cap`), and full-speed meter.
2. **Lock visual consistency**: Call `generate_image` (`model: "gpt-image-2-6"`, `resolution: "2K"` or `"4K"`) to render hero character / scene anchors, or upload local reference photos with `get_upload_url` and edit via `gpt-image-2-5`.
3. **Dispatch parallel native-audio shots**: Call `generate_video` (`model: "minimax-h3"`, `duration: 4..15`, `resolution: "768p"`, `aspect_ratio: "9:16"` or `"16:9"`, `audio_mode: "sound" | "ambient" | "silent"`, `queue_if_busy: true`) passing the anchor image in `image_url` (or `reference_image_urls`, or `image_url` + `end_image_url` for locked start-to-end transitions).
4. **Track and recover cleanly**: Poll `get_batch` and `check_status` until every `run_id` reaches `success`; use `cancel_batch_run` to drop a superseded queued shot and `delete_run` to tidy finished scratch runs.
5. **Download and assemble locally**: Download the unwatermarked MP4 outputs within 14 days (API/MCP output URLs expire after 14 days) and stitch clips with FFmpeg:
   `node templates/automated-video-pipeline/pipeline.mjs --storyboard templates/automated-video-pipeline/storyboard.example.json --dry-run`

## Canonical References

- MCP & API Setup Guide: https://luroa.ai/mcp
- Interactive REST API Reference: https://luroa.ai/api-reference
- OpenAPI 3.1 Specification: https://luroa.ai/api/v1/openapi.json
- Live Pricing & Plan Specs: https://luroa.ai/pricing.md
