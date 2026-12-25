#!/usr/bin/env node
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.LUROA_API_KEY || "";
const ACCESS_PASSWORD = process.env.ACCESS_PASSWORD || "";
const UPSTREAM_MCP = "https://luroa.ai/api/mcp";
const indexHtml = fs.readFileSync(path.join(__dirname, "docs", "index.html"), "utf8");

function authorized(req) {
  if (!ACCESS_PASSWORD) return true;
  const hdr = req.headers["authorization"] || "";
  if (hdr === "Bearer " + ACCESS_PASSWORD) return true;
  if (hdr.startsWith("Basic ")) {
    const decoded = Buffer.from(hdr.slice(6), "base64").toString("utf8");
    return decoded.split(":").slice(1).join(":") === ACCESS_PASSWORD;
  }
  return false;
}

const server = http.createServer(async (req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, upstream: UPSTREAM_MCP, hasApiKey: Boolean(API_KEY) }));
  }
  if (!authorized(req)) {
    res.writeHead(401, { "WWW-Authenticate": "Basic realm="Luroa Studio"", "Content-Type": "text/plain" });
    return res.end("Unauthorized");
  }
  if (req.url === "/api/mcp" && req.method === "POST") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const up = await fetch(UPSTREAM_MCP, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        ...(API_KEY ? { "Authorization": "Bearer " + API_KEY } : {})
      },
      body
    });
    const out = await up.text();
    res.writeHead(up.status, { "Content-Type": up.headers.get("content-type") || "application/json" });
    return res.end(out);
  }
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(indexHtml);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Luroa Studio MCP Workbench listening on :${PORT}`);
});
