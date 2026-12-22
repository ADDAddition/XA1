// Lightweight, dependency-free Markdown parser for assistant replies.
// Produces a typed block tree rendered by <Markdown/> as React nodes (no HTML injection).

export type MdBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; lang: string; code: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "quote"; lines: string[] }
  | { type: "table"; header: string[]; rows: string[][] }
  | { type: "hr" };

export type MdInline =
  | { type: "text"; text: string }
  | { type: "strong"; children: MdInline[] }
  | { type: "em"; children: MdInline[] }
  | { type: "code"; text: string }
  | { type: "link"; href: string; children: MdInline[] }
  | { type: "br" };

const FENCE = /^\s*```\s*([\w+-]*)\s*$/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/;
const UL = /^\s*[-*+•]\s+(.*)$/;
const OL = /^\s*\d+[.)]\s+(.*)$/;
const HR = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const QUOTE = /^\s*>\s?(.*)$/;

function isTableRow(line: string): boolean {
  const t = line.trim();
  return t.startsWith("|") && t.endsWith("|") && t.length > 1;
}

function isTableDivider(line: string): boolean {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);
}

function splitRow(line: string): string[] {
  const t = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return t.split("|").map((c) => c.trim());
}

export function parseMarkdown(src: string): MdBlock[] {
  const lines = String(src ?? "").replace(/\r\n?/g, "\n").split("\n");
  const blocks: MdBlock[] = [];
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) {
      blocks.push({ type: "paragraph", text: para.join("\n") });
      para = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(FENCE);
    if (fence) {
      flushPara();
      const lang = fence[1] || "";
      const code: string[] = [];
      i++;
      while (i < lines.length && !FENCE.test(lines[i])) {
        code.push(lines[i]);
        i++;
      }
      blocks.push({ type: "code", lang, code: code.join("\n") });
      continue;
    }
    if (!line.trim()) {
      flushPara();
      continue;
    }
    if (HR.test(line)) {
      flushPara();
      blocks.push({ type: "hr" });
      continue;
    }
    const h = line.match(HEADING);
    if (h) {
      flushPara();
      blocks.push({ type: "heading", level: h[1].length, text: h[2] });
      continue;
    }
    if (isTableRow(line) && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
      flushPara();
      const header = splitRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      i--;
      blocks.push({ type: "table", header, rows });
      continue;
    }
    if (UL.test(line) || OL.test(line)) {
      flushPara();
      const ordered = OL.test(line) && !UL.test(line);
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i];
        const m = ordered ? cur.match(OL) : cur.match(UL);
        if (m) {
          items.push(m[1]);
        } else if (items.length && /^\s{2,}\S/.test(cur) && !FENCE.test(cur)) {
          items[items.length - 1] += "\n" + cur.trim();
        } else {
          break;
        }
        i++;
      }
      i--;
      blocks.push({ type: "list", ordered, items });
      continue;
    }
    if (QUOTE.test(line)) {
      flushPara();
      const q: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i])) {
        q.push(lines[i].match(QUOTE)![1]);
        i++;
      }
      i--;
      blocks.push({ type: "quote", lines: q });
      continue;
    }
    para.push(line);
  }
  flushPara();
  return blocks;
}

export function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^https?:\/\//i.test(h) || /^mailto:/i.test(h)) return h;
  if (/^www\./i.test(h)) return "https://" + h;
  return null;
}

export function parseInline(src: string): MdInline[] {
  const out: MdInline[] = [];
  const s = String(src ?? "");
  let buf = "";
  const pushText = () => {
    if (buf) {
      out.push({ type: "text", text: buf });
      buf = "";
    }
  };
  let i = 0;
  while (i < s.length) {
    const rest = s.slice(i);
    if (rest[0] === "\n") {
      pushText();
      out.push({ type: "br" });
      i++;
      continue;
    }
    if (rest[0] === "`") {
      const end = rest.indexOf("`", 1);
      if (end > 1) {
        pushText();
        out.push({ type: "code", text: rest.slice(1, end) });
        i += end + 1;
        continue;
      }
    }
    const link = rest.match(/^\[([^\]\n]+)\]\(([^)\s]+)\)/);
    if (link) {
      const href = safeHref(link[2]);
      if (href) {
        pushText();
        out.push({ type: "link", href, children: parseInline(link[1]) });
        i += link[0].length;
        continue;
      }
    }
    const auto = rest.match(/^(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/);
    if (auto && (i === 0 || /[\s(]/.test(s[i - 1]))) {
      pushText();
      out.push({ type: "link", href: auto[1], children: [{ type: "text", text: auto[1] }] });
      i += auto[1].length;
      continue;
    }
    const strong = rest.match(/^\*\*(?!\s)([\s\S]+?)(?<!\s)\*\*/) || rest.match(/^__(?!\s)([\s\S]+?)(?<!\s)__/);
    if (strong) {
      pushText();
      out.push({ type: "strong", children: parseInline(strong[1]) });
      i += strong[0].length;
      continue;
    }
    const em =
      rest.match(/^\*(?!\s)([^*\n]+?)(?<!\s)\*/) ||
      (i === 0 || /[\s(]/.test(s[i - 1]) ? rest.match(/^_(?!\s)([^_\n]+?)(?<!\s)_(?![\w])/) : null);
    if (em) {
      pushText();
      out.push({ type: "em", children: parseInline(em[1]) });
      i += em[0].length;
      continue;
    }
    buf += rest[0];
    i++;
  }
  pushText();
  return out;
}
