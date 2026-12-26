---
name: animate-a-drawing
description: Turn hand-drawn sketches, children's drawings, watercolors, or 2D illustrations into 4–15s 768p animated videos with synchronized sound via Luroa AI Remote MCP (/api/mcp).
---

# Animate a Drawing Workflow (Luroa Studio)

Unlimited AI video & image generator on paid plans: print-sharp pictures and videos that come back with their own sound, and no counter ticking while you work.

## Workflow via `/api/mcp` or REST API v1 (`https://luroa.ai/api-reference`)

1. **Upload the local drawing**: call MCP `get_upload_url` (or `POST /api/v1/uploads/presign` / `POST /api/v1/uploads/inline`), HTTP `PUT` the image bytes to `upload_url`, and capture the CDN `url`.
2. **Animate while preserving line art**: call MCP `generate_video` (or `POST /api/v1/videos` with `model: "minimax-h3"`, `image_url`, `resolution: "768p"`, `duration: 5`–`15`, `sound: true`), keeping brush texture and original strokes intact.
3. **Poll output**: call MCP `check_status` (or `GET /api/v1/runs/{id}`) until `status === "success"` to retrieve the unwatermarked video URL. OpenAPI 3.1 spec: `https://luroa.ai/api/v1/openapi.json`. Studio page: `https://luroa.ai/animate-a-drawing`.
