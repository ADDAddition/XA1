// @ts-nocheck
import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown, safeHref } from "./markdown";
import { formatRecordTime, pickRecorderMime, RECORDER_MIME_CANDIDATES } from "./voice";
import { onRequestPost as transcribe } from "../../functions/api/transcribe.js";

describe("voice messages", () => {
  it("prefers audio/mp4 on iOS Safari and webm on Chrome", () => {
    const ios = (t: string) => t === "audio/mp4" || t === "audio/aac";
    expect(pickRecorderMime(ios)).toBe("audio/mp4");
    const chrome = (t: string) => t.startsWith("audio/webm");
    expect(pickRecorderMime(chrome)).toBe("audio/webm;codecs=opus");
    expect(pickRecorderMime(() => false)).toBe("");
    expect(pickRecorderMime(null)).toBe("");
    expect(RECORDER_MIME_CANDIDATES[0]).toBe("audio/mp4");
  });

  it("formats the recording timer like iMessage", () => {
    expect(formatRecordTime(0)).toBe("0:00");
    expect(formatRecordTime(3.7)).toBe("0:03");
    expect(formatRecordTime(65)).toBe("1:05");
  });

  it("/api/transcribe accepts base64 JSON and raw binary, returns clean text", async () => {
    const calls: unknown[] = [];
    const env = {
      AI: {
        run: async (_model: string, input: unknown) => {
          calls.push(input);
          return { text: "  Bonjour   XA1  " };
        },
      },
    };
    const audio = Buffer.alloc(400, 7).toString("base64");
    const jsonReq = new Request("https://xa1.ai/api/transcribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ audio: "data:audio/mp4;base64," + audio, mime: "audio/mp4", locale: "fr" }),
    });
    const r1 = await transcribe({ request: jsonReq, env });
    expect(r1.status).toBe(200);
    expect(await r1.json()).toMatchObject({ ok: true, text: "Bonjour XA1" });

    const binReq = new Request("https://xa1.ai/api/transcribe", {
      method: "POST",
      headers: { "content-type": "audio/webm", "x-xa1-locale": "en" },
      body: Buffer.alloc(400, 3),
    });
    const r2 = await transcribe({ request: binReq, env });
    expect(r2.status).toBe(200);
    expect((await r2.json()).text).toBe("Bonjour XA1");
    expect(calls).toHaveLength(2);

    const empty = new Request("https://xa1.ai/api/transcribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ audio: "" }),
    });
    expect((await transcribe({ request: empty, env })).status).toBe(400);
  });
});

describe("markdown rendering", () => {
  it("parses headings, lists, code blocks, tables and quotes", () => {
    const blocks = parseMarkdown(
      [
        "# Titre",
        "",
        "Texte **gras** et [lien](https://xa1.ai).",
        "",
        "- un",
        "- deux",
        "",
        "1. a",
        "2. b",
        "",
        "```ts",
        "const x = 1;",
        "```",
        "",
        "| A | B |",
        "|---|---|",
        "| 1 | 2 |",
        "",
        "> citation",
      ].join("\n"),
    );
    expect(blocks.map((b) => b.type)).toEqual(["heading", "paragraph", "list", "list", "code", "table", "quote"]);
    expect(blocks[2]).toMatchObject({ ordered: false, items: ["un", "deux"] });
    expect(blocks[3]).toMatchObject({ ordered: true, items: ["a", "b"] });
    expect(blocks[4]).toMatchObject({ lang: "ts", code: "const x = 1;" });
    expect(blocks[5]).toMatchObject({ header: ["A", "B"], rows: [["1", "2"]] });
  });

  it("parses inline styles and blocks unsafe links", () => {
    const nodes = parseInline("Un **mot** et `code` puis [site](https://xa1.ai) et https://example.com.");
    expect(nodes.map((n) => n.type)).toContain("strong");
    expect(nodes.map((n) => n.type)).toContain("code");
    expect(nodes.filter((n) => n.type === "link")).toHaveLength(2);
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(parseInline("[x](javascript:alert(1))").every((n) => n.type !== "link")).toBe(true);
    expect(parseInline("snake_case_name reste intact").map((n) => n.type)).toEqual(["text"]);
  });
});
