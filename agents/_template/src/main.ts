/**
 * Starter agent — icerberus:agent/agent-ui@0.1.0 via jco componentize.
 */

import { host } from "./wit-host.js";

type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

type Session = {
  greeting: string;
  messages: ChatMessage[];
};

const STATE_KEY = "my-agent/session";

function readConfig(): { greeting: string } {
  try {
    const raw = JSON.parse(host.context.config() || "{}") as { greeting?: string };
    return { greeting: raw.greeting || "Hello — I am a starter iCerberus agent." };
  } catch {
    return { greeting: "Hello — I am a starter iCerberus agent." };
  }
}

async function loadSession(): Promise<Session> {
  const raw = await host.state.get(STATE_KEY);
  if (raw) return JSON.parse(raw) as Session;
  const cfg = readConfig();
  return { greeting: cfg.greeting, messages: [] };
}

async function saveSession(session: Session) {
  await host.state.set(STATE_KEY, JSON.stringify(session));
}

export async function getSession(): Promise<Session> {
  return loadSession();
}

export async function handleMessage(text: string): Promise<{ reply: string; session: Session }> {
  const session = await loadSession();
  session.messages.push({ role: "user", content: text });

  let reply: string;
  try {
    const out = await host.llm.chat({
      model: "default",
      messages: [
        { role: "system", content: "You are a helpful iCerberus agent. Keep replies short." },
        ...session.messages,
      ],
    });
    reply = out.text?.trim() || `Echo: ${text}`;
  } catch (err) {
    host.log.write("warn", `llm unavailable: ${String(err)}`);
    reply = `You said: ${text}\n\n(LLM unavailable — edit src/main.ts for offline logic.)`;
  }

  session.messages.push({ role: "assistant", content: reply });
  await saveSession(session);
  return { reply, session };
}

async function handleHttp(request: {
  method: string;
  path: string;
  body?: string;
}): Promise<{ status: number; headers: Record<string, string>; body: string }> {
  const jsonHeaders = { "content-type": "application/json; charset=utf-8" };
  const method = request.method.toUpperCase();
  const path = request.path.startsWith("/") ? request.path : `/${request.path}`;
  if (method === "GET" && path === "/api/session") {
    const session = await getSession();
    return { status: 200, headers: jsonHeaders, body: JSON.stringify(session) };
  }
  if (method === "POST" && path === "/api/message") {
    let text = "";
    try {
      text = String(JSON.parse(request.body || "{}").text ?? "");
    } catch {
      /* ignore */
    }
    const out = await handleMessage(text);
    return { status: 200, headers: jsonHeaders, body: JSON.stringify(out) };
  }
  return { status: 404, headers: jsonHeaders, body: JSON.stringify({ error: "not found" }) };
}

export const handler = {
  async handle(event: {
    payload:
      | { tag: "start" }
      | { tag: "stop" }
      | { tag: "invoke"; val: { input: string } }
      | { tag: "config-changed" }
      | { tag: "grants-changed" }
      | { tag: "timer"; val?: unknown }
      | { tag: "message"; val?: unknown };
  }) {
    // Top-level WIT result<option<json>, handler-error>: return payload or null; throw on err.
    if (event.payload.tag === "start") {
      host.log.write("info", "starter agent started");
      await loadSession();
    }
    if (event.payload.tag === "invoke") {
      try {
        const input = JSON.parse(event.payload.val.input || "{}") as { text?: string };
        if (typeof input.text === "string") {
          return JSON.stringify(await handleMessage(input.text));
        }
      } catch {
        /* ignore */
      }
      return JSON.stringify(await getSession());
    }
    return null;
  },
};

export const httpBridge = {
  async handle(request: { method: string; path: string; body?: string | null }) {
    const res = await handleHttp({
      method: request.method,
      path: request.path,
      body: request.body ?? undefined,
    });
    return {
      status: res.status,
      headersJson: JSON.stringify(res.headers),
      body: res.body,
    };
  },
};
