// Multi-model router, reasoning extractor, tool-call parser, and small-talk guard.

export const MODEL_CATALOG = {
  gptOss120b: { id: "@cf/openai/gpt-oss-120b", label: "GPT-OSS 120B", api: "responses" },
  gptOss20b: { id: "@cf/openai/gpt-oss-20b", label: "GPT-OSS 20B", api: "responses" },
  llama33_70b: { id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", label: "Llama 3.3 70B", api: "chat" },
  llama4Scout: { id: "@cf/meta/llama-4-scout-17b-16e-instruct", label: "Llama 4 Scout", api: "chat" },
  qwenCoder32b: { id: "@cf/qwen/qwen2.5-coder-32b-instruct", label: "Qwen 2.5 Coder 32B", api: "chat" },
  mistralSmall: { id: "@cf/mistralai/mistral-small-3.1-24b-instruct", label: "Mistral Small 24B", api: "chat" },
};

const CODE_RE = /\b(code|bug|debug|typescript|javascript|python|sql|html|css|react|next\.?js|regex|api|script|json|bash|docker|git|fonction|algorithme|compile|erreur)\b|\x60\x60\x60/i;
const COMPLEX_RE = /\b(analyse|compare|strat[ée]gie|explique|pourquoi|calcul|plan|architecture|résume|raisonne|étape|step by step|why|explain|strategy|math|proof|solve|démontre)\b/i;

const SMALL_TALK_RE = /^(merci(?:\s+(?:beaucoup|bien|infiniment|mille\s+fois|encore|bcp|à\s+toi|tout))?|thanks?(?:\s+(?:a\s+lot|so\s+much|again))?|thank\s+you(?:\s+(?:so\s+much|very\s+much))?|thx|ty|ok(?:ay)?|d['’]accord|parfait|super|g[ée]nial|cool|top|nice|great|awesome|got\s+it|compris|entendu|bien\s+re[çc]u|salut|bonjour|bonsoir|all[ôo]|coucou|hello|hi|hey|yo|[çc]a\s+va\s*\??|how\s+are\s+you\s*\??|au\s+revoir|bye|ciao)[\s!?.👍👌🙏😊]*$/i;

export function isPureThanksOrGreeting(prompt) {
  const clean = String(prompt || "").trim();
  if (!clean || clean.length > 60) return false;
  return SMALL_TALK_RE.test(clean);
}

export function selectModelChain({ mode = "auto", prompt = "", isToolTurn = false } = {}) {
  const m = String(mode || "auto").toLowerCase();
  if (m === "reasoning" || m === "max") {
    return [
      MODEL_CATALOG.gptOss120b,
      MODEL_CATALOG.gptOss20b,
      MODEL_CATALOG.llama33_70b,
      MODEL_CATALOG.llama4Scout,
    ];
  }
  if (m === "code") {
    return [
      MODEL_CATALOG.qwenCoder32b,
      MODEL_CATALOG.gptOss120b,
      MODEL_CATALOG.llama33_70b,
    ];
  }
  if (m === "fast" || m === "rapide") {
    return [
      MODEL_CATALOG.llama33_70b,
      MODEL_CATALOG.llama4Scout,
      MODEL_CATALOG.mistralSmall,
    ];
  }
  if (m === "direct" || m === "private" || m === "privé" || m === "uncensored") {
    return [
      MODEL_CATALOG.mistralSmall,
      MODEL_CATALOG.llama33_70b,
      MODEL_CATALOG.qwenCoder32b,
      MODEL_CATALOG.llama4Scout,
    ];
  }
  if (CODE_RE.test(prompt)) {
    return [
      MODEL_CATALOG.qwenCoder32b,
      MODEL_CATALOG.gptOss120b,
      MODEL_CATALOG.llama33_70b,
    ];
  }
  if (isToolTurn) {
    return [
      MODEL_CATALOG.llama33_70b,
      MODEL_CATALOG.gptOss120b,
      MODEL_CATALOG.llama4Scout,
    ];
  }
  if (COMPLEX_RE.test(prompt) || prompt.length > 90) {
    return [
      MODEL_CATALOG.gptOss120b,
      MODEL_CATALOG.llama33_70b,
      MODEL_CATALOG.llama4Scout,
    ];
  }
  return [
    MODEL_CATALOG.gptOss120b,
    MODEL_CATALOG.llama33_70b,
    MODEL_CATALOG.llama4Scout,
    MODEL_CATALOG.mistralSmall,
  ];
}

export function extractModelResponse(raw) {
  let text = "";
  let reasoning = "";

  if (!raw) return { text: "", reasoning: "" };
  if (typeof raw === "string") {
    text = raw;
  } else if (Array.isArray(raw.output)) {
    const rParts = [];
    const tParts = [];
    for (const item of raw.output) {
      if (!item || typeof item !== "object") continue;
      const chunks = Array.isArray(item.content) ? item.content : [];
      if (item.type === "reasoning") {
        for (const c of chunks) {
          if (typeof c?.text === "string" && c.text.trim()) rParts.push(c.text.trim());
        }
      } else if (item.type === "message") {
        for (const c of chunks) {
          if (typeof c?.text === "string" && c.text.trim()) tParts.push(c.text.trim());
        }
      }
    }
    reasoning = rParts.join("\n").trim();
    text = tParts.join("\n").trim();
  } else if (typeof raw.response === "string") {
    text = raw.response;
  } else if (raw.choices?.[0]?.message) {
    const msg = raw.choices[0].message;
    text = typeof msg.content === "string" ? msg.content : "";
    if (typeof msg.reasoning_content === "string") reasoning = msg.reasoning_content.trim();
  } else if (typeof raw.result?.response === "string") {
    text = raw.result.response;
  }

  const thinkMatches = [];
  text = text.replace(/<think>([\s\S]*?)<\/think>/gi, (_, inner) => {
    if (inner && inner.trim()) thinkMatches.push(inner.trim());
    return "";
  });
  if (thinkMatches.length > 0) {
    reasoning = [reasoning, ...thinkMatches].filter(Boolean).join("\n").trim();
  }

  return { text: text.trim(), reasoning: reasoning.trim() };
}

export function extractLabeledJsonBlocks(text, labelRegex) {
  const blocks = [];
  const ranges = [];
  let searchFrom = 0;
  while (searchFrom < text.length) {
    const sub = text.slice(searchFrom);
    const m = labelRegex.exec(sub);
    if (!m) break;
    const labelStart = searchFrom + m.index;
    const afterLabel = labelStart + m[0].length;
    const rest = text.slice(afterLabel);
    const startOffset = rest.search(/[\{\[]/);
    if (startOffset === -1) break;
    const jsonStart = afterLabel + startOffset;
    const openCh = text[jsonStart];
    const closeCh = openCh === "{" ? "}" : "]";
    let depth = 0;
    let inStr = false;
    let esc = false;
    let jsonEnd = -1;
    for (let i = jsonStart; i < text.length; i++) {
      const ch = text[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === openCh) depth++;
      else if (ch === closeCh) {
        depth--;
        if (depth === 0) {
          jsonEnd = i + 1;
          break;
        }
      }
    }
    if (jsonEnd === -1) break;
    let rangeEnd = jsonEnd;
    const trailing = text.slice(jsonEnd).match(/^\s*\x60\x60\x60/);
    if (trailing) rangeEnd += trailing[0].length;
    try {
      blocks.push(JSON.parse(text.slice(jsonStart, jsonEnd)));
      ranges.push([labelStart, rangeEnd]);
    } catch {
      // ignore malformed
    }
    searchFrom = rangeEnd;
  }
  let cleaned = "";
  let cursor = 0;
  for (const [start, end] of ranges) {
    cleaned += text.slice(cursor, start);
    cursor = end;
  }
  cleaned += text.slice(cursor);
  return { blocks, cleaned: cleaned.trim() };
}

export function parseToolCalls(text) {
  const { blocks, cleaned } = extractLabeledJsonBlocks(
    String(text || ""),
    /TOOL_CALLS?_JSON\s*:?\s*(?:\x60\x60\x60(?:json)?\s*)?|TOOL_CALL\s*:?\s*(?:\x60\x60\x60(?:json)?\s*)?/i,
  );
  const calls = [];
  for (const b of blocks) {
    const list = Array.isArray(b) ? b : Array.isArray(b?.calls) ? b.calls : [b];
    for (const item of list) {
      if (item && typeof item === "object" && typeof item.tool === "string") {
        calls.push({
          tool: item.tool.trim(),
          args: item.args && typeof item.args === "object" ? item.args : item.params && typeof item.params === "object" ? item.params : {},
        });
      }
    }
  }
  return { calls: calls.slice(0, 4), cleaned };
}
