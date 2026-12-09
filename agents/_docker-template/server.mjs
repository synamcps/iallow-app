/**
 * Minimal Docker agent HTTP surface for iCerberus:
 * GET /healthz, GET / (+ static), GET|POST /api/*, optional POST /v1/invoke
 *
 * Syna credentials arrive via env (see docs/agent-development/07-docker-agents.md).
 */

import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const PUBLIC = join(__dirname, "public");

const CONTENT = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

function envInfo() {
  let grants = [];
  try {
    grants = JSON.parse(process.env.ICERBERUS_GRANTS || "[]");
  } catch {
    grants = [];
  }
  return {
    installationId: process.env.ICERBERUS_INSTALLATION_ID || null,
    agentId: process.env.ICERBERUS_AGENT_ID || null,
    accountId: process.env.ICERBERUS_ACCOUNT_ID || null,
    synaBaseUrl: process.env.SYNA_BASE_URL || null,
    hasSynaToken: Boolean(process.env.SYNA_ACCESS_TOKEN),
    hasLlm: Boolean(process.env.LLM_GATEWAY_URL && process.env.LLM_GATEWAY_TOKEN),
    grants,
  };
}

async function synaCall(kind, objectId, method, body) {
  const base = (process.env.SYNA_BASE_URL || "").replace(/\/$/, "");
  const token = process.env.SYNA_ACCESS_TOKEN;
  if (!base || !token) throw new Error("SYNA_BASE_URL / SYNA_ACCESS_TOKEN not set");
  const res = await fetch(`${base}/api/${kind}/${objectId}/${method}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body ?? {}),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  if (!res.ok) throw new Error(`syna ${res.status}: ${typeof data === "string" ? data : JSON.stringify(data)}`);
  return data;
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function serveStatic(req, res, urlPath) {
  let rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\//, "");
  rel = rel.replace(/\.\./g, "");
  const file = join(PUBLIC, rel);
  if (!existsSync(file)) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found");
    return;
  }
  const data = readFileSync(file);
  const ct = CONTENT[extname(file).toLowerCase()] || "application/octet-stream";
  res.writeHead(200, { "content-type": ct });
  res.end(data);
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  if (!chunks.length) return null;
  const raw = Buffer.concat(chunks).toString("utf8");
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

const server = createServer(async (req, res) => {
  const method = (req.method || "GET").toUpperCase();
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const path = url.pathname;

  if (method === "GET" && path === "/healthz") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }

  if (path.startsWith("/api/")) {
    if (method === "GET" && path === "/api/session") {
      sendJson(res, 200, { ok: true, session: envInfo() });
      return;
    }
    if (method === "POST" && path === "/api/notes/search") {
      try {
        const body = await readBody(req);
        const info = envInfo();
        const notes = info.grants.find((g) => g.binding === "notes");
        if (!notes) {
          sendJson(res, 400, { error: "notes grant missing" });
          return;
        }
        const result = await synaCall(notes.kind || "storage", notes.objectId, "search", body || {});
        sendJson(res, 200, { ok: true, result });
      } catch (err) {
        sendJson(res, 502, { error: err instanceof Error ? err.message : String(err) });
      }
      return;
    }
    sendJson(res, 404, { error: `unknown api route ${path}` });
    return;
  }

  if (method === "POST" && path === "/v1/invoke") {
    const body = await readBody(req);
    sendJson(res, 200, { ok: true, echo: body, agentId: process.env.ICERBERUS_AGENT_ID || null });
    return;
  }

  if (method === "GET") {
    serveStatic(req, res, path);
    return;
  }

  res.writeHead(405, { "content-type": "text/plain" });
  res.end("method not allowed");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[agent-docker] listening on :${PORT}`);
});
