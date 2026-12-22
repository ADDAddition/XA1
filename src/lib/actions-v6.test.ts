// @ts-nocheck
import { describe, expect, it } from "vitest";
import { extractIosActionsFromText, looksFrench } from "../../functions/_lib/actions-extract.js";
import { VALID_IOS_ACTIONS } from "../../functions/_lib/tools.js";
import { extractActionsBlock } from "./ios-actions";

const FENCED =
  'Sure — I’ll open Safari on your iOS.\n\n```json\n{\n  "version": 2,\n  "steps": [\n    { "action": "open_url", "params": { "url": "https://accounts.google.com/SignUp" } }\n  ]\n}\n```';

describe("iOS action JSON extraction (server)", () => {
  it("extracts a fenced json steps block and removes it from the visible text", () => {
    const r = extractIosActionsFromText(FENCED, { validSet: VALID_IOS_ACTIONS });
    expect(r.actions).toEqual([{ action: "open_url", params: { url: "https://accounts.google.com/SignUp" } }]);
    expect(r.cleaned).toBe("Sure — I’ll open Safari on your iOS.");
    expect(r.cleaned).not.toContain("version");
    expect(r.cleaned).not.toContain("```");
  });

  it("extracts raw objects, arrays, ACTIONS_JSON and kind/args shapes", () => {
    const raw = extractIosActionsFromText('Voici.\n{"version":2,"steps":[{"kind":"open_app","args":{"name":"Safari"}}]}', { validSet: VALID_IOS_ACTIONS });
    expect(raw.actions).toEqual([{ action: "open_app", params: { name: "Safari" } }]);
    expect(raw.cleaned).toBe("Voici.");
    const arr = extractIosActionsFromText('Plan :\n[{"action":"dark_mode","params":{"state":"on"}}]', { validSet: VALID_IOS_ACTIONS });
    expect(arr.actions).toEqual([{ action: "dark_mode", params: { state: "on" } }]);
    const labeled = extractIosActionsFromText('Ok\nACTIONS_JSON:\n{"version":2,"steps":[{"action":"flashlight","params":{}}]}', { validSet: VALID_IOS_ACTIONS });
    expect(labeled.actions).toEqual([{ action: "flashlight", params: {} }]);
    expect(labeled.cleaned).toBe("Ok");
  });

  it("leaves ordinary JSON examples untouched and strips action JSON even when actions are disabled", () => {
    const cfg = extractIosActionsFromText('Exemple : ```json\n{"name":"xa1","value":1}\n```');
    expect(cfg.actions).toEqual([]);
    expect(cfg.cleaned).toContain('"name":"xa1"');
    const smallTalk = extractIosActionsFromText(FENCED, { allowActions: false, validSet: VALID_IOS_ACTIONS });
    expect(smallTalk.actions).toEqual([]);
    expect(smallTalk.cleaned).not.toContain("steps");
  });

  it("removes leaked raw tool-call JSON and keeps ios_actions steps", () => {
    const leak = extractIosActionsFromText('{\n"tool":"ios_actions",\n"args":\n}\n✅ Safari s’ouvre maintenant sur le site Google.', { validSet: VALID_IOS_ACTIONS });
    expect(leak.cleaned).toBe("✅ Safari s’ouvre maintenant sur le site Google.");
    const withSteps = extractIosActionsFromText('{"tool":"ios_actions","args":{"steps":[{"action":"open_url","params":{"url":"https://www.google.com"}}]}}\nSafari ouvert.', { validSet: VALID_IOS_ACTIONS });
    expect(withSteps.actions).toEqual([{ action: "open_url", params: { url: "https://www.google.com" } }]);
    expect(withSteps.cleaned).toBe("Safari ouvert.");
    const onlyJson = extractIosActionsFromText('{\n  "version": 2,\n  "steps": [\n    { "action": "open_url", "params": { "url": "https://www.google.com" } }\n  ]\n}', { validSet: VALID_IOS_ACTIONS });
    expect(onlyJson.actions).toHaveLength(1);
    expect(onlyJson.cleaned).toBe("");
  });

  it("detects French user messages", () => {
    expect(looksFrench("Ouvre Safari sur Google")).toBe(true);
    expect(looksFrench("Open Safari on Google")).toBe(false);
  });
});

describe("iOS action JSON extraction (client safety net)", () => {
  it("removes fenced action JSON and returns structured actions", () => {
    const r = extractActionsBlock(FENCED);
    expect(r.actions).toEqual([{ action: "open_url", params: { url: "https://accounts.google.com/SignUp" } }]);
    expect(r.cleanText).toBe("Sure — I’ll open Safari on your iOS.");
  });

  it("removes leaked tool-call JSON on the client", () => {
    const r = extractActionsBlock('{\n"tool":"ios_actions",\n"args":\n}\n✅ Safari s’ouvre maintenant sur le site Google.');
    expect(r.cleanText).toBe("✅ Safari s’ouvre maintenant sur le site Google.");
  });

  it("still handles the legacy ACTIONS_JSON marker", () => {
    const r = extractActionsBlock('Bonne nuit\nACTIONS_JSON: {"version":2,"steps":[{"action":"dark_mode","params":{"state":"on"}}]}');
    expect(r.actions).toEqual([{ action: "dark_mode", params: { state: "on" } }]);
    expect(r.cleanText).toBe("Bonne nuit");
  });
});
