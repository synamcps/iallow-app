/**
 * Starter agent — mirror of the CV Tailor layout (src + ui + agent.manifest.yaml).
 *
 * Target world: icerberus:agent/agent-ui@0.1.0
 * Host ABI: see icerberus/spec/wit/agent.wit and docs/agent-development/05-host-api.md
 *
 * Until jco emits a full component, Market uploads use ICERBERUS_GUEST_RUNTIME=1
 * (guest-runtime stub). Chat can still run via ui-host / runner adapters while you develop.
 */

declare const host: {
  context: { config(): string };
  state: {
    get(key: string): Promise<string | null>;
    set(key: string, value: string): Promise<void>;
  };
  llm: {
    chat(req: {
      model: string;
      messages: { role: string; content: string }[];
    }): Promise<{ text: string }>;
  };
  log: { write(level: string, message: string): void };
};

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

/** Session snapshot for UI GET /api/session */
export async function getSession(): Promise<Session> {
  return loadSession();
}

/** Handle a user chat turn for UI POST /api/message */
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

export {};
