---
name: stickman-animation-maker
description: Plan and generate 4–15 second stick-figure animations, fight choreography, and faceless explainer shorts with native synchronized voice and sound effects on MiniMax H3 via Luroa AI Remote MCP (/api/mcp).
---

# Stickman Animation Maker Workflow (Luroa Studio)

Unlimited AI video & image generator on paid plans: print-sharp pictures and videos that come back with their own sound, and no counter ticking while you work.

## When to use this skill

Use this skill when creating stick-figure shorts, whiteboard explainers, or animated action sequences with synced voiceover and sound effects on Luroa AI (`https://luroa.ai/stickman-animation-maker`).

## Workflow via `/api/mcp` or REST API v1 (`https://luroa.ai/api-reference`)

1. **Optional keyframe design** (MCP `generate_image` or `POST /api/v1/images`, `model: "gpt-image-2-6"`, `aspect_ratio: "9:16"` or `"16:9"`): crisp black ink stickman on a warm studio paper grid.
2. **Generate synced audio animation** (MCP `generate_video` or `POST /api/v1/videos`, `model: "minimax-h3"`, `duration: 4`–`15`, `resolution: "768p"`, `sound: true`): specify clear stick-figure action beats, sound effects (whooshes, footsteps, chalkboard clicks), and quoted dialogue lines.
3. **Extend multi-shot episodes**: lock start and end frames via `image_url` + `end_image_url`, or queue parallel shots with `queue_if_busy: true` on paid plans (`https://luroa.ai/pricing`). OpenAPI 3.1 spec: `https://luroa.ai/api/v1/openapi.json`.
