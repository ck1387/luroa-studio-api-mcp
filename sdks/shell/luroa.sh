#!/usr/bin/env bash
set -euo pipefail
# Luroa AI Studio — Curl CLI Helper for REST API v1 (/api/v1/*) & Streamable HTTP MCP (/api/mcp)
# API Reference: https://luroa.ai/api-reference
# OpenAPI 3.1:   https://luroa.ai/api/v1/openapi.json
#
# Usage:
#   ./luroa.sh models                                 # Public model catalog (no key required)
#   ./luroa.sh tools                                  # Public MCP tools/list (no key required)
#   LUROA_API_KEY=sk-... ./luroa.sh status            # Subscription tier, slots & speed meter
#   LUROA_API_KEY=sk-... ./luroa.sh image "consistent character turnaround sheet" 2K 1:1
#   LUROA_API_KEY=sk-... ./luroa.sh video "stickman running across grid with crisp footsteps" 768p 9:16 5
#   LUROA_API_KEY=sk-... ./luroa.sh run <run_id>      # Poll run status & output URLs
#   LUROA_API_KEY=sk-... ./luroa.sh runs [limit]      # List recent library runs
#   LUROA_API_KEY=sk-... ./luroa.sh batch             # Inspect active video batch queue
#   LUROA_API_KEY=sk-... ./luroa.sh presign image/png 245760

BASE="${LUROA_BASE_URL:-https://luroa.ai}"
CMD="${1:-models}"

json_escape() {
  python3 -c 'import json,sys;print(json.dumps(sys.stdin.read()))'
}

case "$CMD" in
  models)
    curl -sS "$BASE/api/v1/models" \
      -H "Accept: application/json"
    ;;
  tools)
    curl -sS -X POST "$BASE/api/mcp" \
      -H "Content-Type: application/json" \
      -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
    ;;
  status|account)
    curl -sS "$BASE/api/v1/account" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Accept: application/json"
    ;;
  image)
    PROMPT="${2:?Provide prompt}"
    RES="${3:-2K}"
    RATIO="${4:-1:1}"
    ESCAPED="$(printf '%s' "$PROMPT" | json_escape)"
    curl -sS -X POST "$BASE/api/v1/images" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Content-Type: application/json" \
      -d "{\"prompt\":$ESCAPED,\"model\":\"gpt-image-2-6\",\"resolution\":\"$RES\",\"aspect_ratio\":\"$RATIO\",\"count\":1}"
    ;;
  video)
    PROMPT="${2:?Provide prompt}"
    RES="${3:-768p}"
    RATIO="${4:-16:9}"
    DUR="${5:-5}"
    ESCAPED="$(printf '%s' "$PROMPT" | json_escape)"
    curl -sS -X POST "$BASE/api/v1/videos" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Content-Type: application/json" \
      -d "{\"prompt\":$ESCAPED,\"model\":\"minimax-h3\",\"resolution\":\"$RES\",\"aspect_ratio\":\"$RATIO\",\"duration\":$DUR,\"sound\":true}"
    ;;
  run)
    RUN_ID="${2:?Provide run_id}"
    curl -sS "$BASE/api/v1/runs/$RUN_ID" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Accept: application/json"
    ;;
  runs)
    LIMIT="${2:-10}"
    curl -sS "$BASE/api/v1/runs?limit=$LIMIT" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Accept: application/json"
    ;;
  batch)
    curl -sS "$BASE/api/v1/batch" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Accept: application/json"
    ;;
  presign)
    CT="${2:?Provide content_type (image/jpeg|image/png|image/webp)}"
    SIZE="${3:?Provide exact file size in bytes}"
    curl -sS -X POST "$BASE/api/v1/uploads/presign" \
      -H "Authorization: Bearer ${LUROA_API_KEY:?Set LUROA_API_KEY=sk-...}" \
      -H "Content-Type: application/json" \
      -d "{\"content_type\":\"$CT\",\"size\":$SIZE}"
    ;;
  *)
    echo "Usage: $0 {models|tools|status|image <prompt> [res] [ratio]|video <prompt> [res] [ratio] [dur]|run <id>|runs [limit]|batch|presign <content_type> <size>}" >&2
    exit 2
    ;;
esac
echo ""
