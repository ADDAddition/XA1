// Extracts iOS action plans from any format an LLM may emit, and removes them from the visible reply.
// Supported: "ACTIONS_JSON: {...}", fenced ```json blocks, raw {"version":2,"steps":[...]} objects,
// arrays [{"action":...}], and steps shaped as {action, params} or {kind, args}.

const KNOWN_TOOL_NAMES = new Set([
  "ios_actions",
  "web_search",
  "web_fetch",
  "weather",
  "finance_rates",
  "news_rss",
  "compute",
  "memory_save",
  "memory_list",
  "memory_delete",
  "generate_image",
  "create_file",
]);

function matchBalanced(text, start) {
  const open = text[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function looksLikeActionJson(value) {
  const items = Array.isArray(value)
    ? value
    : value && typeof value === "object" && Array.isArray(value.steps)
      ? value.steps
      : value && typeof value === "object" && Array.isArray(value.actions)
        ? value.actions
        : null;
  if (!items) return false;
  if (!Array.isArray(value) && value && typeof value === "object" && ("version" in value || "steps" in value)) return true;
  return items.some((it) => it && typeof it === "object" && (typeof it.action === "string" || typeof it.kind === "string"));
}

function normalizeSteps(value, validSet) {
  const items = Array.isArray(value)
    ? value
    : value && typeof value === "object" && Array.isArray(value.steps)
      ? value.steps
      : value && typeof value === "object" && Array.isArray(value.actions)
        ? value.actions
        : [];
  const out = [];
  for (const item of items.slice(0, 25)) {
    if (!item || typeof item !== "object") continue;
    const action = String(item.action ?? item.kind ?? item.type ?? item.name ?? "").trim();
    if (!action || (validSet && !validSet.has(action))) continue;
    const rawParams =
      item.params && typeof item.params === "object"
        ? item.params
        : item.args && typeof item.args === "object"
          ? item.args
          : item.parameters && typeof item.parameters === "object"
            ? item.parameters
            : {};
    const params = {};
    for (const [k, v] of Object.entries(rawParams)) {
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
        params[k.slice(0, 40)] = typeof v === "string" ? v.slice(0, 400) : v;
      }
    }
    // Flat shape: {"action":"open_url","url":"https://..."}
    for (const [k, v] of Object.entries(item)) {
      if (["action", "kind", "type", "name", "params", "args", "parameters"].includes(k)) continue;
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") params[k.slice(0, 40)] = typeof v === "string" ? v.slice(0, 400) : v;
    }
    out.push({ action, params });
  }
  return out;
}

/**
 * Returns { actions, cleaned }. Any JSON block that looks like an action plan is removed from the text,
 * even when actions are not allowed (small talk) or steps are unknown — the user never sees raw action JSON.
 */
export function extractIosActionsFromText(input, { allowActions = true, validSet = null } = {}) {
  let text = String(input || "");
  const actions = [];
  const ranges = [];

  // 1) Fenced code blocks (json or unlabeled) whose content is an action plan
  const fenceRe = /\x60\x60\x60[ \t]*([\w-]*)[ \t]*\n?([\s\S]*?)\x60\x60\x60/g;
  let fm;
  while ((fm = fenceRe.exec(text))) {
    const body = fm[2].trim();
    if (!/^[\[{]/.test(body)) continue;
    let parsed = null;
    try {
      parsed = JSON.parse(body);
    } catch {
      continue;
    }
    const toolKey = body.match(/^\{\s*"([a-z_]+)"\s*:/i)?.[1] || "";
    const isToolJson =
      (parsed && typeof parsed === "object" && !Array.isArray(parsed) && typeof parsed.tool === "string") ||
      (Array.isArray(parsed) && parsed.length > 0 && parsed.every((it) => it && typeof it === "object" && typeof it.tool === "string")) ||
      KNOWN_TOOL_NAMES.has(toolKey);
    if (!looksLikeActionJson(parsed) && !isToolJson) continue;
    if (allowActions) {
      if (looksLikeActionJson(parsed)) actions.push(...normalizeSteps(parsed, validSet));
      else if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.tool === "ios_actions") {
        actions.push(...normalizeSteps(parsed.args && typeof parsed.args === "object" ? parsed.args : parsed, validSet));
      } else if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.ios_actions && typeof parsed.ios_actions === "object") {
        actions.push(...normalizeSteps(parsed.ios_actions, validSet));
      }
    }
    ranges.push([fm.index, fm.index + fm[0].length]);
  }

  const inRange = (idx) => ranges.some(([s, e]) => idx >= s && idx < e);

  // 2) Labeled or raw JSON objects/arrays outside fences
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ((ch !== "{" && ch !== "[") || inRange(i)) continue;
    const end = matchBalanced(text, i);
    if (end === -1) continue;
    const slice = text.slice(i, end);
    // Array of raw tool calls leaked into the final answer: [{"tool":"weather","args":{...}}]
    if (ch === "[") {
      let arr = null;
      try {
        arr = JSON.parse(slice);
      } catch {
        arr = null;
      }
      if (Array.isArray(arr) && arr.length > 0 && arr.every((it) => it && typeof it === "object" && typeof it.tool === "string")) {
        if (allowActions) {
          for (const it of arr) {
            if (it.tool === "ios_actions") actions.push(...normalizeSteps(it.args && typeof it.args === "object" ? it.args : it, validSet));
          }
        }
        let st = i;
        const lab = text.slice(0, i).match(/TOOL_CALLS?_JSON\s*:?\s*$/i);
        if (lab) st = i - lab[0].length;
        ranges.push([st, end]);
        i = end - 1;
        continue;
      }
    }
    // Tool-named JSON leaked into the final answer, e.g. {"ios_actions": {...}} or {"ios_actions":}
    if (ch === "{") {
      const keyMatch = slice.match(/^\{\s*"([a-z_]+)"\s*:/i);
      const key = keyMatch ? keyMatch[1] : "";
      if (key && KNOWN_TOOL_NAMES.has(key)) {
        let obj = null;
        try {
          obj = JSON.parse(slice);
        } catch {
          obj = null;
        }
        if (obj && key === "ios_actions" && allowActions && obj[key] && typeof obj[key] === "object") {
          actions.push(...normalizeSteps(obj[key], validSet));
        }
        ranges.push([i, end]);
        i = end - 1;
        continue;
      }
    }
    // Raw server-tool call JSON leaked into the final answer, e.g. {"tool":"ios_actions","args":{...}}
    if (ch === "{" && /"tool"\s*:/.test(slice)) {
      let toolObj = null;
      try {
        toolObj = JSON.parse(slice);
      } catch {
        toolObj = null;
      }
      if (toolObj && typeof toolObj === "object" && typeof toolObj.tool === "string") {
        if (toolObj.tool === "ios_actions" && allowActions) {
          const args = toolObj.args && typeof toolObj.args === "object" ? toolObj.args : toolObj;
          actions.push(...normalizeSteps(args, validSet));
        }
        ranges.push([i, end]);
        i = end - 1;
        continue;
      }
      if (!toolObj) {
        // malformed tool JSON: drop it anyway
        ranges.push([i, end]);
        i = end - 1;
        continue;
      }
    }
    if (!/"(steps|actions|action|kind)"\s*:/.test(slice)) {
      continue;
    }
    let parsed = null;
    try {
      parsed = JSON.parse(slice);
    } catch {
      continue;
    }
    if (!looksLikeActionJson(parsed)) continue;
    if (allowActions) actions.push(...normalizeSteps(parsed, validSet));
    // include a preceding label like "ACTIONS_JSON:" and surrounding fence markers if any
    let start = i;
    const before = text.slice(0, i);
    const label = before.match(/(?:ACTIONS_JSON|IOS_ACTIONS|ACTIONS)\s*:?\s*(?:\x60\x60\x60(?:json)?\s*)?$/i);
    if (label) start = i - label[0].length;
    let rangeEnd = end;
    const after = text.slice(end).match(/^\s*\x60\x60\x60/);
    if (after) rangeEnd = end + after[0].length;
    ranges.push([start, rangeEnd]);
    i = rangeEnd - 1;
  }

  ranges.sort((a, b) => a[0] - b[0]);
  let cleaned = "";
  let cursor = 0;
  for (const [s, e] of ranges) {
    if (s < cursor) continue;
    cleaned += text.slice(cursor, s);
    cursor = e;
  }
  cleaned += text.slice(cursor);

  // Drop truncated/unbalanced tool-call JSON fragments left at the start of a reply
  cleaned = cleaned.replace(/^\s*\{\s*"tool"\s*:\s*"[^"]*"[\s\S]*?\n\s*\}(?=\s|$)/, "");
  cleaned = cleaned.replace(/^\s*\{\s*"(?:ios_actions|web_search|weather|compute|finance_rates)"\s*:[\s\S]*?\n\s*\}(?=\s|$)/, "");
  cleaned = cleaned.replace(/^\s*\{\s*"(?:version|steps)"\s*:[\s\S]*?\n\s*\}(?=\s|$)/, (m) => {
    try {
      JSON.parse(m);
      return "";
    } catch {
      return "";
    }
  });

  // Remove leftover labels / empty fences
  cleaned = cleaned
    .replace(/^\s*(?:ACTIONS_JSON|IOS_ACTIONS)\s*:?\s*$/gim, "")
    .replace(/\x60\x60\x60(?:json)?\s*\x60\x60\x60/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (ranges.length > 0) {
    cleaned = cleaned
      .split("\n")
      .filter((line) => !/^\s*[\[\]{}(),;]+\s*$/.test(line))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (/^[\s\[\]{}(),.;:]*$/.test(cleaned)) cleaned = "";
  }

  // Deduplicate identical consecutive steps
  const dedup = [];
  for (const a of actions) {
    const prev = dedup[dedup.length - 1];
    if (prev && prev.action === a.action && JSON.stringify(prev.params) === JSON.stringify(a.params)) continue;
    dedup.push(a);
  }

  return { actions: dedup.slice(0, 25), cleaned, found: ranges.length > 0 };
}

/** Lightweight French detection for user messages (used to enforce French replies). */
export function looksFrench(text) {
  const t = " " + String(text || "").toLowerCase() + " ";
  if (/[àâçéèêëîïôùûüœ]/.test(t)) return true;
  const hits = t.match(/\b(le|la|les|un|une|des|du|de|et|est|je|tu|ouvre|moi|pour|avec|dans|sur|quoi|quel|quelle|comment|merci|bonjour|salut|fais|peux|veux|svp|stp|météo|meteo)\b/g);
  return Boolean(hits && hits.length >= 2);
}
