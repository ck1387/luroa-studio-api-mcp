---
name: animate-a-drawing
description: Turn hand-drawn sketches, children's drawings, watercolors, or 2D illustrations into 4–15s 768p animated videos with synchronized sound via Luroa AI Remote MCP (/api/mcp).
---

# Animate a Drawing Workflow (Luroa Studio)

Unlimited AI video & image generator on paid plans: print-sharp pictures and videos that come back with their own sound, and no counter ticking while you work.

## Workflow via `/api/mcp`

1. **Upload the local drawing**: call `get_upload_url` (`content_type: "image/png"` or `"image/jpeg"`, `size_bytes`), HTTP `PUT` the image bytes to `upload_url`, and capture `public_url`.
2. **Animate while preserving line art**: call `generate_video` (`model: "minimax-h3"`, `image_url: public_url`, `resolution: "768p"`, `duration: 5`–`15`, `sound: true`), keeping brush texture and original strokes intact.
3. **Poll output**: call `check_status` with `run_id` until `status === "success"` to retrieve the unwatermarked video URL. Studio page: `https://luroa.ai/animate-a-drawing`.
