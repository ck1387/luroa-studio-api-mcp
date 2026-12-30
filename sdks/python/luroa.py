"""Zero-dependency Python 3.9+ SDK for Luroa AI Studio REST API v1 & Remote MCP."""
from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional


class LuroaClient:
    """Thin stdlib client for https://luroa.ai/api/v1/* and https://luroa.ai/api/mcp.

    Interactive API Reference: https://luroa.ai/api-reference
    OpenAPI 3.1 Specification: https://luroa.ai/api/v1/openapi.json
    """

    def __init__(self, api_key: str = "", base_url: str = "https://luroa.ai") -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")

    def _request(
        self,
        method: str,
        path: str,
        payload: Optional[Dict[str, Any]] = None,
        *,
        auth: bool = True,
        query: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        url = f"{self.base_url}{path}"
        if query:
            filtered = {k: v for k, v in query.items() if v is not None}
            if filtered:
                url = f"{url}?{urllib.parse.urlencode(filtered)}"

        headers = {
            "Accept": "application/json",
            "User-Agent": "luroa-python-sdk/1.2",
        }
        data: Optional[bytes] = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(payload).encode("utf-8")
        if auth and self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"

        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"HTTP {exc.code}: {body}") from exc

    # --- Public discovery (no API key required) ---

    def list_models(self) -> Dict[str, Any]:
        """Fetch live model IDs, resolutions, aspect ratios, durations, and limits."""
        return self._request("GET", "/api/v1/models", auth=False)

    def list_mcp_tools(self) -> Dict[str, Any]:
        """Inspect hosted Streamable HTTP MCP tools via POST /api/mcp."""
        return self._request(
            "POST",
            "/api/mcp",
            {"jsonrpc": "2.0", "id": 1, "method": "tools/list"},
            auth=False,
        )

    # --- Account ---

    def get_account(self) -> Dict[str, Any]:
        """Get active subscription tier, concurrency slots, batch cap, and full-speed meter."""
        return self._request("GET", "/api/v1/account")

    def account_status(self) -> Dict[str, Any]:
        """Backward-compatible alias for get_account()."""
        return self.get_account()

    # --- Generation ---

    def generate_image(
        self,
        prompt: str,
        *,
        model: Optional[str] = None,
        image_urls: Optional[List[str]] = None,
        resolution: str = "2K",
        aspect_ratio: Optional[str] = None,
        count: int = 1,
        output_format: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Submit an image generation (GPT Image 2.6) or 1-4 photo edit (GPT Image 2.5) run."""
        body: Dict[str, Any] = {
            "prompt": prompt,
            "resolution": resolution,
            "count": count,
        }
        if model is not None:
            body["model"] = model
        if image_urls:
            body["image_urls"] = image_urls
        if aspect_ratio is not None:
            body["aspect_ratio"] = aspect_ratio
        if output_format is not None:
            body["output_format"] = output_format
        return self._request("POST", "/api/v1/images", body)

    def generate_video(
        self,
        prompt: str,
        *,
        model: str = "minimax-h3",
        duration: int = 5,
        resolution: str = "768p",
        aspect_ratio: str = "16:9",
        audio_mode: Optional[str] = None,
        sound: bool = True,
        image_url: Optional[str] = None,
        end_image_url: Optional[str] = None,
        reference_image_urls: Optional[List[str]] = None,
        first_frame_lock: Optional[bool] = None,
        prompt_optimization: Optional[str] = None,
        negative_prompt: Optional[str] = None,
        queue_if_busy: bool = False,
        batch: Optional[bool] = None,
    ) -> Dict[str, Any]:
        """Submit a 4-15s native-audio MiniMax H3 video run (optionally queued when slots are busy)."""
        body: Dict[str, Any] = {
            "prompt": prompt,
            "model": model,
            "duration": duration,
            "resolution": resolution,
            "aspect_ratio": aspect_ratio,
            "sound": sound,
            "queue_if_busy": bool(queue_if_busy or batch),
        }
        if audio_mode is not None:
            body["audio_mode"] = audio_mode
        if image_url is not None:
            body["image_url"] = image_url
        if end_image_url is not None:
            body["end_image_url"] = end_image_url
        if reference_image_urls:
            body["reference_image_urls"] = reference_image_urls
        if first_frame_lock is not None:
            body["first_frame_lock"] = first_frame_lock
        if prompt_optimization is not None:
            body["prompt_optimization"] = prompt_optimization
        if negative_prompt is not None:
            body["negative_prompt"] = negative_prompt
        return self._request("POST", "/api/v1/videos", body)

    # --- Runs ---

    def list_runs(
        self,
        *,
        media_type: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 10,
        page: int = 1,
    ) -> Dict[str, Any]:
        """List recent image and video runs in your account library."""
        return self._request(
            "GET",
            "/api/v1/runs",
            query={
                "media_type": media_type,
                "status": status,
                "limit": limit,
                "page": page,
            },
        )

    def get_run(self, run_id: str) -> Dict[str, Any]:
        """Poll run status and retrieve unwatermarked CDN output URLs."""
        encoded = urllib.parse.quote(run_id, safe="")
        return self._request("GET", f"/api/v1/runs/{encoded}")

    def query_run(self, task_id: str) -> Dict[str, Any]:
        """Backward-compatible alias for get_run()."""
        return self.get_run(task_id)

    def delete_run(self, run_id: str) -> Dict[str, Any]:
        """Hide a completed or failed run from your account library."""
        encoded = urllib.parse.quote(run_id, safe="")
        return self._request("DELETE", f"/api/v1/runs/{encoded}")

    # --- Batch Queue ---

    def get_batch(self, batch_id: Optional[str] = None) -> Dict[str, Any]:
        """Inspect your active video batch queue and remaining capacity."""
        return self._request("GET", "/api/v1/batch", query={"batch_id": batch_id})

    def cancel_batch_run(self, run_id: str) -> Dict[str, Any]:
        """Cancel a queued video run before it starts rendering."""
        encoded = urllib.parse.quote(run_id, safe="")
        return self._request("DELETE", f"/api/v1/batch/{encoded}")

    # --- Uploads ---

    def presign_upload(self, content_type: str, size: int) -> Dict[str, Any]:
        """Request a presigned R2 PUT URL for a local JPG, PNG, or WebP photo (up to 10 MB)."""
        return self._request(
            "POST",
            "/api/v1/uploads/presign",
            {"content_type": content_type, "size": size},
        )

    def inline_upload(self, data_base64: str) -> Dict[str, Any]:
        """Upload a base64 or data-URL image (up to 8 MB raw bytes) directly to Luroa CDN."""
        return self._request(
            "POST",
            "/api/v1/uploads/inline",
            {"data_base64": data_base64},
        )
