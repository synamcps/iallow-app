/**
 * WIT host imports for jco componentize (world agent-ui).
 */

declare module "icerberus:agent/context@0.1.0" {
  export function get(): {
    installationId: string;
    agentId: string;
    agentVersion: string;
    invocationId: string;
    environment: string;
    locale: string;
  };
  export function config(): string;
  export function remainingMs(): bigint;
}

declare module "icerberus:agent/log@0.1.0" {
  export function write(level: string, message: string, fields?: string | null): void;
}

declare module "icerberus:agent/state@0.1.0" {
  export function get(key: string): Promise<string | null>;
  export function set(key: string, value: string): Promise<void>;
}

declare module "icerberus:agent/llm@0.1.0" {
  export type ContentPart = { tag: "text"; val: string } | { tag: string; val?: unknown };
  export type Message = {
    role: string;
    content: ContentPart[];
    toolCalls?: unknown[];
    toolCallId?: string | null;
  };
  export type ChatRequest = {
    model: string;
    messages: Message[];
    tools?: unknown[];
    toolChoice?: unknown;
    maxOutputTokens?: number | null;
    temperature?: number | null;
    responseSchema?: string | null;
    stopSequences?: string[];
  };
  export type ChatResponse = {
    message: Message;
    finishReason: string;
    usage: unknown;
    model: string;
  };
  export function chat(request: ChatRequest): Promise<ChatResponse>;
}

import * as context from "icerberus:agent/context@0.1.0";
import * as log from "icerberus:agent/log@0.1.0";
import * as state from "icerberus:agent/state@0.1.0";
import * as llm from "icerberus:agent/llm@0.1.0";

function flattenText(message: llm.Message | undefined): string {
  if (!message?.content) return "";
  return message.content
    .filter((p): p is { tag: "text"; val: string } => p.tag === "text" && typeof p.val === "string")
    .map((p) => p.val)
    .join("\n");
}

export const host = {
  context: {
    config: () => context.config(),
    get: () => context.get(),
  },
  log: {
    write(level: string, message: string, fields?: string | null) {
      log.write(level, message, fields ?? undefined);
    },
  },
  state: {
    get: (key: string) => state.get(key),
    set: (key: string, value: string) => state.set(key, value),
  },
  llm: {
    async chat(req: {
      model: string;
      messages: { role: string; content: string }[];
    }): Promise<{ text: string }> {
      const response = await llm.chat({
        model: req.model,
        messages: req.messages.map((m) => ({
          role: m.role,
          content: [{ tag: "text" as const, val: m.content }],
          toolCalls: [],
          toolCallId: undefined,
        })),
        tools: [],
        toolChoice: undefined,
        maxOutputTokens: undefined,
        temperature: undefined,
        responseSchema: undefined,
        stopSequences: [],
      });
      return { text: flattenText(response.message) };
    },
  },
};
