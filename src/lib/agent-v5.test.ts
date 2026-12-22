// @ts-nocheck
import { describe, expect, it } from "vitest";
import { computeStats, convertUnit, encodeOrHash, evaluateMath, formatTimezone } from "../../functions/_lib/compute.js";
import { deleteMemory, listMemories, normalizeDeviceUuid, saveMemory } from "../../functions/_lib/memory-kv.js";
import { generateQrSvg } from "../../functions/_lib/qr.js";
import {
  extractModelResponse,
  isPureThanksOrGreeting,
  parseToolCalls,
  selectModelChain,
} from "../../functions/_lib/router.js";
import { isSafePublicUrl } from "../../functions/_lib/tools.js";

describe("XA1 v5 compute tools", () => {
  it("evaluates scientific math safely without eval", () => {
    expect(evaluateMath("2 + 3 * 4")).toBe(14);
    expect(evaluateMath("sqrt(144) + 2^3")).toBe(20);
    expect(evaluateMath("round(pi, 4)")).toBe(3.1416);
    expect(() => evaluateMath("process.exit(1)")).toThrow();
  });

  it("converts units and temperatures accurately", () => {
    expect(convertUnit(100, "c", "f")).toBe(212);
    expect(convertUnit(10, "km", "mi")).toBeCloseTo(6.21371, 4);
    expect(convertUnit(1, "gb", "mb")).toBe(1024);
  });

  it("computes stats, timezones, and SHA-256", async () => {
    const s = computeStats([10, 20, 30, 40]);
    expect(s.avg).toBe(25);
    expect(s.median).toBe(25);
    expect(formatTimezone("America/Toronto", "2026-12-22T12:00:00Z")).toContain("2026-12-22");
    const hash = await encodeOrHash("sha256", "xa1");
    expect(hash).toHaveLength(64);
  });
});

describe("XA1 v5 model router & thinking parser", () => {
  it("routes modes to verified Workers AI models with fallbacks", () => {
    expect(selectModelChain({ mode: "auto", prompt: "Explique la relativité" })[0].id).toBe("@cf/openai/gpt-oss-120b");
    expect(selectModelChain({ mode: "auto", prompt: "Fix this TypeScript bug" })[0].id).toBe("@cf/qwen/qwen2.5-coder-32b-instruct");
    expect(selectModelChain({ mode: "fast", prompt: "hi" })[0].id).toBe("@cf/meta/llama-3.3-70b-instruct-fp8-fast");
    expect(selectModelChain({ mode: "direct", prompt: "opinion" })[0].id).toBe("@cf/mistralai/mistral-small-3.1-24b-instruct");
    expect(selectModelChain({ mode: "reasoning", prompt: "solve" }).length).toBeGreaterThanOrEqual(3);
  });

  it("extracts native reasoning from GPT-OSS Responses API and <think> tags", () => {
    const res1 = extractModelResponse({
      output: [
        { type: "reasoning", content: [{ text: "Step 1: check weather." }] },
        { type: "message", content: [{ text: "Il fait -5 °C à Montréal." }] },
      ],
    });
    expect(res1.reasoning).toContain("Step 1");
    expect(res1.text).toBe("Il fait -5 °C à Montréal.");

    const res2 = extractModelResponse("<think>Compute 2+2</think>La réponse est 4.");
    expect(res2.reasoning).toBe("Compute 2+2");
    expect(res2.text).toBe("La réponse est 4.");
  });

  it("parses TOOL_CALLS_JSON blocks cleanly", () => {
    const parsed = parseToolCalls('TOOL_CALLS_JSON:\n[{"tool":"weather","args":{"city":"Montreal"}}]');
    expect(parsed.calls).toEqual([{ tool: "weather", args: { city: "Montreal" } }]);
    expect(parsed.cleaned).toBe("");
  });

  it("prevents recycling previous macros on pure thanks or greetings", () => {
    expect(isPureThanksOrGreeting("Merci !")).toBe(true);
    expect(isPureThanksOrGreeting("Thanks!")).toBe(true);
    expect(isPureThanksOrGreeting("ok")).toBe(true);
    expect(isPureThanksOrGreeting("Bonjour")).toBe(true);
    expect(isPureThanksOrGreeting("Merci, mets le mode nuit")).toBe(false);
    expect(isPureThanksOrGreeting("/macro nuit")).toBe(false);
  });
});

describe("XA1 v5 UUID-isolated memory, QR & SSRF", () => {
  it("isolates memory strictly by random UUID v4", async () => {
    expect(normalizeDeviceUuid("shared-global")).toBe("");
    const userA = "11111111-1111-4111-8111-111111111111";
    const userB = "22222222-2222-4222-8222-222222222222";
    const saved = await saveMemory({}, userA, "Prefers metric units");
    expect(saved).not.toBeNull();
    expect((await listMemories({}, userA)).length).toBe(1);
    expect((await listMemories({}, userB)).length).toBe(0);
    await deleteMemory({}, userA, saved!.id);
    expect((await listMemories({}, userA)).length).toBe(0);
  });

  it("generates scannable SVG QR codes and blocks private SSRF URLs", () => {
    const svg = generateQrSvg("https://xa1.ai");
    expect(svg).toContain("<svg");
    expect(svg).toContain("<rect");
    expect(isSafePublicUrl("https://xa1.ai")).toBe(true);
    expect(isSafePublicUrl("http://127.0.0.1/admin")).toBe(false);
    expect(isSafePublicUrl("http://169.254.169.254/latest/meta-data")).toBe(false);
  });
});
