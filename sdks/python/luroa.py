"""Zero-dependency Python 3.9+ SDK for Luroa AI Studio REST API & Remote MCP."""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional


class LuroaClient:
    """Thin client for https://luroa.ai/api/mcp and https://luroa.ai/openapi.json."""

    def __init__(self, api_key: str = "", base_url: str = "https://luroa.ai") -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")

    def _post(self, path: str, payload: Dict[str, Any], auth: bool = True) -> Dict[str, Any]:
        headers = {"Content-Type": "application/json", "User-Agent": "luroa-python-sdk/1.0"}
        if auth and self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        req = urllib.request.Request(
            f"{self.base_url}{path}",
            data=json.dumps(payload).encode("utf-8"),
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"HTTP {exc.code}: {body}") from exc

    def list_mcp_tools(self) -> Dict[str, Any]:
        return self._post("/api/mcp", {"jsonrpc": "2.0", "id": 1, "method": "tools/list"}, auth=False)

    def generate_image(
        self,
        prompt: str,
        *,
        model: Optional[str] = None,
        resolution: str = "2K",
        aspect_ratio: str = "1:1",
        count: int = 1,
        image_urls: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        is_edit = bool(image_urls)
        opts: Dict[str, Any] = {"resolution": resolution, "aspect_ratio": aspect_ratio, "n": count}
        if image_urls:
            opts["image_input"] = image_urls
        return self._post(
            "/api/ai/generate",
            {
                "provider": "auto",
                "mediaType": "image",
                "model": model or ("gpt-image-2-5" if is_edit else "gpt-image-2-6"),
                "scene": "image-to-image" if is_edit else "text-to-image",
                "prompt": prompt,
                "options": opts,
            },
        )

    def generate_video(
        self,
        prompt: str,
        *,
        resolution: str = "768p",
        aspect_ratio: str = "16:9",
        duration: int = 5,
        sound: bool = True,
        image_url: Optional[str] = None,
        end_image_url: Optional[str] = None,
        reference_image_urls: Optional[List[str]] = None,
        batch: bool = False,
    ) -> Dict[str, Any]:
        image_input = (
            [image_url, end_image_url]
            if (image_url and end_image_url)
            else ([image_url] if image_url else reference_image_urls)
        )
        opts: Dict[str, Any] = {
            "resolution": resolution,
            "aspect_ratio": aspect_ratio,
            "duration": duration,
            "sound": sound,
        }
        if image_input:
            opts["image_input"] = image_input
        if end_image_url:
            opts["end_frame"] = True
        return self._post(
            "/api/ai/generate",
            {
                "provider": "auto",
                "mediaType": "video",
                "model": "minimax-h3",
                "scene": "image-to-video" if image_input else "text-to-video",
                "prompt": prompt,
                "batch": batch,
                "options": opts,
            },
        )

    def query_run(self, task_id: str) -> Dict[str, Any]:
        return self._post("/api/ai/query", {"taskId": task_id})

    def account_status(self) -> Dict[str, Any]:
        return self._post("/api/user/get-user-credits", {})
