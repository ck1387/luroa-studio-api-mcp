---
name: consistent-character-ai
description: Build consistent character sheets and multi-scene frames with GPT Image 2.6/2.5 (up to 4K), then animate them with native synchronized sound on MiniMax H3 via Luroa AI Remote MCP (/api/mcp) or REST API.
---

# Consistent Character AI Workflow (Luroa Studio)

Unlimited AI video & image generator on paid plans: print-sharp pictures and videos that come back with their own sound, and no counter ticking while you work.

## When to use this skill

Use this skill when a user wants to keep one locked character (face, hair, wardrobe, lighting proportions) consistent across multiple scenes, poses, or episodic video shots on Luroa AI.

## Live Endpoints

- Remote Streamable HTTP MCP: `https://luroa.ai/api/mcp` (`tools/list` public; `tools/call` requires active paid subscriber `Authorization: Bearer sk-...` from `https://luroa.ai/settings/apikeys`)
- Interactive REST API Reference: `https://luroa.ai/api-reference` (`POST /api/v1/images`, `POST /api/v1/videos`, `GET /api/v1/runs/{id}`)
- OpenAPI 3.1 Spec: `https://luroa.ai/api/v1/openapi.json`
- Live Model Catalog: `https://luroa.ai/api/v1/models`
- Pricing Markdown: `https://luroa.ai/pricing.md`
- Studio Page: `https://luroa.ai/consistent-character-ai`

## Recommended 3-Step Pipeline

1. **Generate the base character turnaround** (`generate_image`, `model: "gpt-image-2-6"`, `resolution: "2K"` or `"4K"`): request front, 3/4, side, and expression grid on a clean neutral backdrop.
2. **Place the same character in new scenes** (`generate_image`, `model: "gpt-image-2-5"`, `image_urls: [turnaroundUrl]`): lock facial structure and clothing while varying camera angle, background, and lighting.
3. **Animate with synchronized sound** (`generate_video`, `model: "minimax-h3"`, `image_url: sceneFrameUrl`, `duration: 5`–`15`, `resolution: "768p"`, `sound: true`): put spoken dialogue in quotes and describe ambient room acoustics.
