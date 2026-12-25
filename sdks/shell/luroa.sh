#!/usr/bin/env bash
set -euo pipefail
# Luroa AI Studio — Curl CLI Helper for Streamable HTTP MCP & REST API
# Usage:
#   ./luroa.sh tools                  # Public discovery (no key required)
#   LUROA_API_KEY=sk-... ./luroa.sh status
#   LUROA_API_KEY=sk-... ./luroa.sh image "consistent character turnaround sheet" 2K 1:1
#   LUROA_API_KEY=sk-... ./luroa.sh video "stickman running across grid with crisp footsteps" 768p 9:16 5

BASE="${LUROA_BASE_URL:-https://luroa.ai}"
CMD="${1:-tools}"

case "$CMD" in
  tools)
    curl -sS -X POST "$BASE/api/mcp" \
      -H "Content-Type: application/json" \
      -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
    ;;
  status)
    curl -sS -X POST "$BASE/api/user/get-user-credits" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Content-Type: application/json" -d '{}'
    ;;
  image)
    PROMPT="${2:?Provide prompt}"
    RES="${3:-2K}"
    RATIO="${4:-1:1}"
    curl -sS -X POST "$BASE/api/ai/generate" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Content-Type: application/json" \
      -d "{\"provider\":\"auto\",\"mediaType\":\"image\",\"model\":\"gpt-image-2-6\",\"scene\":\"text-to-image\",\"prompt\":$(printf '%s' "$PROMPT" | python3 -c 'import json,sys;print(json.dumps(sys.stdin.read()))'),\"options\":{\"resolution\":\"$RES\",\"aspect_ratio\":\"$RATIO\",\"n\":1}}"
    ;;
  video)
    PROMPT="${2:?Provide prompt}"
    RES="${3:-768p}"
    RATIO="${4:-16:9}"
    DUR="${5:-5}"
    curl -sS -X POST "$BASE/api/ai/generate" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Content-Type: application/json" \
      -d "{\"provider\":\"auto\",\"mediaType\":\"video\",\"model\":\"minimax-h3\",\"scene\":\"text-to-video\",\"prompt\":$(printf '%s' "$PROMPT" | python3 -c 'import json,sys;print(json.dumps(sys.stdin.read()))'),\"options\":{\"resolution\":\"$RES\",\"aspect_ratio\":\"$RATIO\",\"duration\":$DUR,\"sound\":true}}"
    ;;
  *)
    echo "Usage: $0 {tools|status|image <prompt> [res] [ratio]|video <prompt> [res] [ratio] [dur]}" >&2
    exit 2
    ;;
esac
echo ""
