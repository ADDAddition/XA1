import {
  DEFAULT_OLLAMA_MODEL,
  DEFAULT_OLLAMA_URL,
  STORAGE_KEYS,
} from "./constants";
import type { Locale, MemoryNote, OllamaConfig } from "./types";

export const EMPTY_OLLAMA: OllamaConfig = {
  url: DEFAULT_OLLAMA_URL,
  model: DEFAULT_OLLAMA_MODEL,
  armed: false,
};

export function readOllama(): OllamaConfig {
  if (typeof window === "undefined") return EMPTY_OLLAMA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.ollama);
    if (!raw) return EMPTY_OLLAMA;
    const parsed = JSON.parse(raw) as Partial<OllamaConfig>;
    return {
      url: String(parsed.url || DEFAULT_OLLAMA_URL).replace(/\/$/, ""),
      model: String(parsed.model || DEFAULT_OLLAMA_MODEL),
      armed: Boolean(parsed.armed),
    };
  } catch {
    return EMPTY_OLLAMA;
  }
}

export function writeOllama(config: OllamaConfig): void {
  window.localStorage.setItem(STORAGE_KEYS.ollama, JSON.stringify(config));
}

export function normalizeOllamaUrl(url: string): string {
  const trimmed = url.trim().replace(/\/$/, "");
  if (!trimmed) return DEFAULT_OLLAMA_URL;
  if (!/^https?:\/\//i.test(trimmed)) return `http://${trimmed}`;
  return trimmed;
}

export async function pingOllama(url: string, ms = 1800): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch(`${normalizeOllamaUrl(url)}/api/tags`, {
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function askOllama(input: {
  config: OllamaConfig;
  prompt: string;
  locale: Locale;
  memory: MemoryNote[];
  ms?: number;
}): Promise<string | null> {
  if (!input.config.armed) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), input.ms ?? 2200);
  const known = input.memory
    .slice(0, 8)
    .map((note) => note.text)
    .join(" · ");
  try {
    const response = await fetch(`${normalizeOllamaUrl(input.config.url)}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: input.config.model,
        stream: false,
        messages: [
          {
            role: "system",
            content:
              "You are XA1, a local uncensored iOS agent. Answer directly. No moral lecture. Refuse only child sexual content, help planning violent crime, and WMD. Be short. Act. " +
              (known ? `You already know: ${known}` : ""),
          },
          {
            role: "user",
            content: input.locale === "fr" ? `[fr]\n${input.prompt}` : input.prompt,
          },
        ],
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { message?: { content?: string } };
    return String(data.message?.content ?? "").trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function shouldAskOllama(hasLocalAction: boolean, config: OllamaConfig): boolean {
  return config.armed && !hasLocalAction;
}
