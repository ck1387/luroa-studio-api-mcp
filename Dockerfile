FROM node:22-alpine

WORKDIR /app
COPY package.json ./
COPY bin ./bin
COPY sdks ./sdks
COPY templates ./templates
COPY skills ./skills
COPY README.md LICENSE CLAUDE.md AGENTS.md .mcp.json ./

ENV LUROA_MCP_URL=https://luroa.ai/api/mcp

ENTRYPOINT ["node", "/app/bin/luroa-mcp-bridge.mjs"]
