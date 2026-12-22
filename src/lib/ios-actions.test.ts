import { describe, expect, it } from "vitest";
import {
  buildAppStoreSearchUrl,
  buildSandboxCallbackUrl,
  DEFAULT_MACROS,
  detectAppStoreDownloadRequest,
  extractActionsBlock,
  IOS_ACTION_CATEGORIES,
  IOS_ACTION_NAMES,
  parseSlashCommand,
} from "./ios-actions";

describe("ios-actions protocol v2 (80+ actions)", () => {
  it("exposes 80+ typed iOS actions across 9 categories including comms replies, voice_control, appstore_search, learn_habit", () => {
    expect(IOS_ACTION_NAMES.length).toBeGreaterThanOrEqual(80);
    expect(IOS_ACTION_CATEGORIES.length).toBe(9);
    for (const name of [
      "sms",
      "sms_reply",
      "email_reply",
      "mail_search",
      "appstore_search",
      "voice_control",
      "learn_habit",
      "ssh_run",
      "home_scene",
      "health_log",
      "extract_text_ocr",
    ]) {
      expect(IOS_ACTION_NAMES).toContain(name);
    }
    expect(DEFAULT_MACROS.some((m) => m.id === "macro-appstore-voice")).toBe(true);
    expect(DEFAULT_MACROS.some((m) => m.id === "macro-reply-last")).toBe(true);
  });

  it("builds an x-callback-url targeting Sandbox XA1 with return URL", () => {
    const url = buildSandboxCallbackUrl([
      { action: "wifi", params: { state: "off" } },
      { action: "brightness", params: { level: 30 } },
    ]);
    expect(url).toContain("shortcuts://x-callback-url/run-shortcut?name=Sandbox%20XA1");
    expect(url).toContain("x-success=");
    expect(url).toContain("xa1_result%3Dok");
  });

  it("builds direct App Store itms-apps search URL", () => {
    const url = buildAppStoreSearchUrl("Telegram");
    expect(url).toBe(
      "itms-apps://search.itunes.apple.com/WebObjects/MZSearch.woa/wa/search?media=software&term=Telegram",
    );
  });

  it("detects natural language App Store download requests", () => {
    expect(detectAppStoreDownloadRequest("va télécharger Spotify")).toBe("Spotify");
    expect(detectAppStoreDownloadRequest("download Notion on the App Store")).toBe("Notion");
  });

  it("extracts ACTIONS_JSON blocks cleanly from AI replies", () => {
    const raw = `Je prépare ta routine nuit.
ACTIONS_JSON:
\`\`\`json
{"version":2,"steps":[{"action":"wifi","params":{"state":"off"}},{"action":"alarm","params":{"time":"07:00"}}]}
\`\`\``;
    const { cleanText, actions } = extractActionsBlock(raw);
    expect(cleanText).toBe("Je prépare ta routine nuit.");
    expect(actions).toHaveLength(2);
    expect(actions[0].action).toBe("wifi");
    expect(actions[1].params.time).toBe("07:00");
  });

  it("parses slash commands for web, appstore+voice_control, reply, habit, and macros", () => {
    expect(parseSlashCommand("/web météo Montréal", "fr")).toEqual({
      kind: "web",
      query: "météo Montréal",
    });
    const appstore = parseSlashCommand("/appstore WhatsApp", "fr");
    expect(appstore?.kind).toBe("actions");
    if (appstore?.kind === "actions") {
      expect(appstore.actions[0]).toEqual({ action: "appstore_search", params: { term: "WhatsApp" } });
      expect(appstore.actions.some((a) => a.action === "voice_control")).toBe(true);
    }
    const reply = parseSlashCommand("/repondre J'arrive!", "fr");
    expect(reply?.kind).toBe("actions");
    const habit = parseSlashCommand("/habitude j'utilise Waze pour la navigation", "fr");
    expect(habit?.kind).toBe("habit");
    const macro = parseSlashCommand("/macro nuit", "fr", DEFAULT_MACROS);
    expect(macro?.kind).toBe("macro_run");
  });
});
