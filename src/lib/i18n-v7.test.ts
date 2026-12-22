// @ts-nocheck
import { describe, expect, it } from "vitest";
import { detectBrowserLocale, guessTextSpeechLang, isLocale, matchLocale, resolveInitialLocale, UI_LOCALES } from "./locales";
import { ui } from "./ui-strings";
import { t, COPY } from "./i18n";
import { onRequestPost as transcribe } from "../../functions/api/transcribe.js";
import { onRequestPost as agent } from "../../functions/api/agent.js";

function stubNavigator(languages: string[]) {
  Object.defineProperty(globalThis, "navigator", { value: { languages, language: languages[0] }, configurable: true });
}

describe("multilingual UI", () => {
  it("supports the 14 requested UI languages", () => {
    expect([...UI_LOCALES].sort()).toEqual(["ar", "de", "en", "es", "fr", "hi", "it", "ja", "ko", "nl", "pt", "ru", "tr", "zh"]);
    for (const l of UI_LOCALES) {
      expect(COPY[l]).toBeTruthy();
      expect(t(l, "tabTeam")).toBeTruthy();
    }
  });

  it("maps browser tags to UI locales and falls back to English for rare languages", () => {
    expect(matchLocale("fr-CA")).toBe("fr");
    expect(matchLocale("pt-BR")).toBe("pt");
    expect(matchLocale("zh-Hans-CN")).toBe("zh");
    expect(matchLocale("ar-MA")).toBe("ar");
    expect(matchLocale("sv-SE")).toBeNull();
    expect(isLocale("xx")).toBe(false);
    stubNavigator(["sv-SE", "es-MX", "en-US"]);
    expect(detectBrowserLocale()).toBe("es");
    stubNavigator(["sv-SE"]);
    expect(detectBrowserLocale()).toBe("en");
  });

  it("uses a manual choice when stored, otherwise auto-detects", () => {
    const store: Record<string, string> = {};
    Object.defineProperty(globalThis, "window", {
      value: { localStorage: { getItem: (k: string) => store[k] ?? null } },
      configurable: true,
    });
    stubNavigator(["ja-JP"]);
    expect(resolveInitialLocale()).toEqual({ locale: "ja", mode: "auto" });
    store["xa1.localeMode"] = "manual";
    store["xa1_lang"] = "de";
    expect(resolveInitialLocale()).toEqual({ locale: "de", mode: "manual" });
  });

  it("translates app strings for other languages and falls back to English", () => {
    expect(ui("fr", "howCanIHelp")).toBe("Comment puis-je t’aider ?");
    expect(ui("es", "howCanIHelp")).toBe("¿En qué puedo ayudarte?");
    expect(ui("ar", "listen")).toBe("استمع");
    expect(ui("ja", "transcribing")).toBe("文字起こし中…");
  });

  it("picks a TTS language from the script of the reply", () => {
    expect(guessTextSpeechLang("مرحبا كيف حالك", "en")).toBe("ar-SA");
    expect(guessTextSpeechLang("こんにちは", "en")).toBe("ja-JP");
    expect(guessTextSpeechLang("안녕하세요", "en")).toBe("ko-KR");
    expect(guessTextSpeechLang("你好", "en")).toBe("zh-CN");
    expect(guessTextSpeechLang("Привет", "en")).toBe("ru-RU");
    expect(guessTextSpeechLang("Bonjour", "fr")).toBe("fr-CA");
    expect(guessTextSpeechLang("Hola", "es")).toBe("es-ES");
  });
});

describe("voice + agent language auto-detection", () => {
  it("/api/transcribe never forces a language so Whisper auto-detects", async () => {
    const calls: any[] = [];
    const env = { AI: { run: async (_m: string, input: any) => { calls.push(input); return { text: " Hola  mundo " }; } } };
    const audio = Buffer.from(new Uint8Array(400).fill(7)).toString("base64");
    const req = new Request("https://xa1.ai/api/transcribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ audio, mime: "audio/mp4", locale: "fr" }),
    });
    const res = await transcribe({ request: req, env });
    const data = await res.json();
    expect(data.text).toBe("Hola mundo");
    expect(calls[0].language).toBeUndefined();
  });

  it("/api/agent asks the model to answer in the user's detected language and accepts any UI locale", async () => {
    const seen: any[] = [];
    const env = {
      AI: {
        run: async (_m: string, input: any) => {
          seen.push(input);
          return { response: "La capital de España es Madrid." };
        },
      },
    };
    const req = new Request("https://xa1.ai/api/agent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt: "¿Cuál es la capital de España?", history: [], locale: "es", mode: "auto" }),
    });
    const res = await agent({ request: req, env });
    const data = await res.json();
    expect(res.status).toBe(200);
    const sys = JSON.stringify(seen);
    expect(sys).toMatch(/detect the language of the user/i);
    expect(sys).toContain("Spanish");
    expect(JSON.stringify(seen)).not.toContain("Réponds en français");
    expect(String(data.reply)).not.toMatch(/"steps"|"tool"/);
  });
});
