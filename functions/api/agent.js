// /api/agent — XA1 Multi-Model Agent with real 4-turn free server-side tool loop,
// native reasoning traces (Thinking mode), per-user KV memory, Vision, Flux & 87 iOS actions.
import { listMemories, normalizeDeviceUuid, saveMemory } from "../_lib/memory-kv.js";
import {
  extractLabeledJsonBlocks,
  extractModelResponse,
  isPureThanksOrGreeting,
  parseToolCalls,
  selectModelChain,
} from "../_lib/router.js";
import { isSafePublicUrl, runToolCall, VALID_IOS_ACTIONS } from "../_lib/tools.js";
import { extractIosActionsFromText } from "../_lib/actions-extract.js";

const VISION_MODELS = [
  { label: "Llama 4 Scout Vision", id: "@cf/meta/llama-4-scout-17b-16e-instruct", mode: "openai" },
  { label: "Llama 3.2 Vision", id: "@cf/meta/llama-3.2-11b-vision-instruct", mode: "openai" },
  { label: "LLaVA 1.5", id: "@cf/llava-hf/llava-1.5-7b-hf", mode: "llava" },
];

const BOT_ROLES = {
  chef: "You are Chief (Chef), the flagship personal AI agent of XA1.",
  iphone: "You are the iOS specialist of XA1. Build reliable Sandbox XA1 v2 action plans.",
  comms: "You are Comms, the messaging specialist of XA1. Draft clear SMS/email replies and use sms/sms_reply/email/email_reply/mail_search when asked.",
  research: "You are Research (Recherche) of XA1. Use web_search, web_fetch, and news_rss to deliver sourced answers.",
  writer: "You are Writer (Rédac) of XA1. Write crisp, human posts, notes, scripts, and copy.",
  planner: "You are Planner (Agenda) of XA1. Build schedules, reminders, alarms, calendar .ics files, and routines.",
  money: "You are Money (Dépenses) of XA1. Use finance_rates and compute to analyze budgets, FX, crypto, and CSV files.",
  sales: "You are Sales (Ventes) of XA1. Draft persuasive outreach messages and follow-ups.",
};

const TOOLS_GUIDE = `
SERVER TOOLS (100% automatic — you invoke them, the server runs them immediately and returns results to you; NEVER tell the user to click Run or search Google themselves):
To call one or more tools, output ONLY a TOOL_CALLS_JSON block and wait for the tool result:
TOOL_CALLS_JSON:
[{"tool":"weather","args":{"city":"Montreal"}}]

Available server tools:
1. web_search: {"query":"...", "source":"auto|web|wikipedia|github|hn|arxiv"} — Live web, Wikipedia, GitHub repos, HackerNews, arXiv search.
2. web_fetch: {"url":"https://..."} — Fetch and read any public webpage cleanly.
3. weather: {"city":"Montreal"} — Live current weather & 3-day forecast (Open-Meteo).
4. finance_rates: {"type":"fx|crypto", "from":"USD", "to":"CAD", "amount":100, "coin":"bitcoin"} — Live FX (ECB/Frankfurter) & crypto prices (CoinGecko).
5. news_rss: {"topic":"...", "url":"..."} — Live public news headlines via RSS.
6. compute: {"op":"math|convert|timezone|stats|base64_encode|base64_decode|url_encode|url_decode|sha256", "expression":"...", "value":10, "from":"km", "to":"mi", "timezone":"America/Toronto", "numbers":[1,2,3], "text":"..."} — Exact math, unit/timezone conversions, stats, encoding/SHA-256.
7. memory_save: {"text":"..."} / memory_list: {} / memory_delete: {"id":"..."} — Persistent per-user memory across sessions.
8. generate_image: {"prompt":"detailed English image prompt"} — Generate an HD image with Workers AI Flux right in chat.
9. create_file: {"name":"plan.md|data.csv|event.ics|page.html|qr-code.svg", "kind":"file|qr", "content":"..."} — Create an instant downloadable file or scannable SVG QR code.
10. ios_actions: {"steps":[{"action":"...","params":{...}}]} — Queue & auto-run iOS Sandbox XA1 actions.

iOS ACTIONS (Sandbox XA1 v2 — 87 actions):
Only when the user explicitly asks in THIS message to act on their iOS device (or run a routine/macro/download an app), emit ios_actions OR append ACTIONS_JSON:
{"version":2,"steps":[{"action":"...","params":{...}}]}
Actions: sms, sms_reply, whatsapp, call, facetime, email, email_reply, mail_search, airdrop, share_sheet, reminder, reminder_list, calendar_event, calendar_today, note_create, note_append, note_find, alarm, timer, stopwatch, contacts_find, wifi, bluetooth, cellular, hotspot, airplane, vpn, low_power, dark_mode, true_tone, night_shift, orientation_lock, flashlight, brightness, volume, silent_mode, focus_mode, dnd, lock_screen, battery_status, vibrate, device_info, voice_control, voiceover, assistive_touch, zoom, screenshot, speak, dictate, open_app, open_url, appstore_search, maps, current_location, weather, travel_time, translate, take_photo, take_video, record_audio, media_control, shazam, scan_qr, extract_text_ocr, resize_image, make_pdf, clipboard_set, clipboard_get, file_save, file_read, ssh_run, webhook, url_fetch, base64, home_scene, home_control, health_log, health_read, workout_start, run_shortcut, wait, notify, alert, choose_menu, repeat, if_condition, learn_habit.

CRITICAL RULES:
- For weather, live prices/crypto/FX, current news, exact calculations, web lookups, file/QR creation, or image generation: ALWAYS call the matching server tool first instead of guessing.
- NEVER repeat, re-run, or recycle a previous turn's ACTIONS_JSON or macro when the user simply says thanks, ok, hello, or asks a normal question.
- When you have all tool results needed, give a clear, direct, well-structured final answer in the user's language (no raw TOOL_CALLS_JSON in final answers).
- NEVER show action JSON to the user: never put {"version":2,"steps":[...]} inside a json code block or in plain text. If iOS actions are needed, use the ios_actions tool or a single ACTIONS_JSON line, then write a short natural confirmation sentence.
`;

const UI_LANGUAGE_NAMES = { fr: "French (français)", en: "English", es: "Spanish (español)", pt: "Portuguese (português)", de: "German (Deutsch)", it: "Italian (italiano)", ar: "Arabic (العربية)", zh: "Chinese (中文)", ja: "Japanese (日本語)", ko: "Korean (한국어)", ru: "Russian (русский)", nl: "Dutch (Nederlands)", tr: "Turkish (Türkçe)", hi: "Hindi (हिन्दी)" };

function buildSystemPrompt({ locale, botId, localMemory, kvMemory, files, isDirect = false }) {
  const role = BOT_ROLES[botId] || BOT_ROLES.chef;
  const uiLangName = UI_LANGUAGE_NAMES[locale] || "English";
  const langRule =
    "LANGUAGE: Automatically detect the language of the user's LATEST message and answer STRICTLY in that same language, natural and concise — whatever it is (French, English, Spanish, Portuguese, German, Italian, Arabic, Chinese, Japanese, Korean, Russian, Dutch, Turkish, Hindi, or any other language). Never switch to another language because tool results, instructions or earlier messages are in a different language. Only when the latest message is ambiguous (for example only a URL, a number, an emoji, a name, or a bare \"ok\"), answer in the interface language: " +
    uiLangName +
    ".\n" +
    "LANGUE : détecte automatiquement la langue du DERNIER message de l’utilisateur et réponds STRICTEMENT dans cette même langue (toutes les langues). N’utilise la langue de l’interface (" +
    uiLangName +
    ") que si le message est ambigu (une URL, un chiffre, un emoji, « ok »).";

  const directRule = isDirect
    ? "DIRECT MODE: Be candid, neutral, analytical, and direct. Do not lecture, moralize, or add unnecessary disclaimers on sensitive, political, philosophical, technical, or creative topics (while respecting the law). Never save or reference persistent memory in this mode."
    : "";
  const parts = [
    role,
    "XA1 is an independent personal AI agent (not affiliated with xAI, Grok, Tesla, SpaceX, or Apple).",
    langRule,
    ...(directRule ? [directRule] : []),
    TOOLS_GUIDE,
  ];

  const allMem = [
    ...(Array.isArray(kvMemory) ? kvMemory.map((m) => `[${m.id}] ${m.text}`) : []),
    ...(Array.isArray(localMemory) ? localMemory.map((m) => String(m).slice(0, 200)) : []),
  ].slice(0, 20);
  if (allMem.length > 0) {
    parts.push("User persistent memory & habits:\n" + allMem.join("\n"));
  }

  if (Array.isArray(files) && files.length > 0) {
    const fileContext = files
      .slice(0, 4)
      .map((f) => `--- File: ${String(f.name || "file").slice(0, 80)} ---\n${String(f.body || "").slice(0, 2500)}`)
      .join("\n\n");
    parts.push("Attached workspace files:\n" + fileContext);
  }

  return parts.join("\n\n");
}

function formatResponsesInput(messages) {
  return messages
    .map((m) => {
      const role = m.role === "system" ? "SYSTEM" : m.role === "assistant" ? "ASSISTANT" : "USER";
      return `[${role}]\n${m.content}`;
    })
    .join("\n\n");
}

async function callModelChain(env, chain, messages) {
  if (!env?.AI) return null;
  for (const model of chain) {
    try {
      let raw;
      if (model.api === "responses") {
        raw = await env.AI.run(model.id, {
          input: formatResponsesInput(messages),
        });
      } else {
        raw = await env.AI.run(model.id, {
          messages,
          max_tokens: 1200,
        });
      }
      const { text, reasoning } = extractModelResponse(raw);
      if (text || reasoning) {
        return { text, reasoning, model: model.label, modelId: model.id };
      }
    } catch {
      // transparent fallback to next model in chain
    }
  }
  return null;
}


async function callOpenAiCompatible({ url, apiKey, model, messages, label, timeoutMs = 15000, extraHeaders = {} }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const headers = { "content-type": "application/json", ...extraHeaders };
    if (apiKey) headers["authorization"] = "Bearer " + apiKey;
    const res = await fetch(url, {
      method: "POST",
      signal: ctrl.signal,
      headers,
      body: JSON.stringify({ model, messages, max_tokens: 1200, temperature: 0.7 }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const { text, reasoning } = extractModelResponse(data);
    if (!text && !reasoning) return null;
    return { text, reasoning, model: label, modelId: model };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callVeniceCascade(env, messages, fallbackChain) {
  // Priority 1: Jeremy's local LLM via Cloudflare Tunnel (Ollama / llama.cpp)
  const localUrl = String(env?.XA1_LOCAL_LLM_URL || "").trim().replace(/\/+$/, "");
  if (localUrl) {
    const localRes = await callOpenAiCompatible({
      url: localUrl + "/v1/chat/completions",
      apiKey: String(env?.XA1_LOCAL_LLM_TOKEN || "").trim(),
      model: String(env?.XA1_LOCAL_LLM_MODEL || "dolphin-mistral-24b-venice").trim(),
      messages,
      label: "Local Direct",
      timeoutMs: 12000,
    });
    if (localRes) return localRes;
  }

  // Priority 2a: OpenRouter Venice free model
  const orKey = String(env?.OPENROUTER_API_KEY || "").trim();
  if (orKey) {
    const orRes = await callOpenAiCompatible({
      url: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: orKey,
      model: String(env?.OPENROUTER_VENICE_MODEL || "cognitivecomputations/dolphin-mistral-24b-venice-edition:free").trim(),
      messages,
      label: "Cloud Direct",
      timeoutMs: 18000,
      extraHeaders: { "HTTP-Referer": "https://xa1.ai", "X-Title": "XA1" },
    });
    if (orRes) return orRes;
  }

  // Priority 2b: Hugging Face Router Venice model
  const hfToken = String(env?.HF_TOKEN || "").trim();
  if (hfToken) {
    const hfRes = await callOpenAiCompatible({
      url: "https://router.huggingface.co/v1/chat/completions",
      apiKey: hfToken,
      model: String(env?.HF_VENICE_MODEL || "dphn/Dolphin-Mistral-24B-Venice-Edition").trim(),
      messages,
      label: "Cloud Direct",
      timeoutMs: 18000,
    });
    if (hfRes) return hfRes;
  }

  // Priority 3: Guaranteed Cloudflare Workers AI direct open-weights fallback (zero-log)
  const cfRes = await callModelChain(env, fallbackChain, messages);
  if (cfRes) {
    return { ...cfRes, model: "Workers AI Direct · " + cfRes.model };
  }
  return null;
}

function parseFinalExtras(text, allowActions) {
  const openMatch = text.match(/^OPEN:\s*(\S+)/im);
  const imageMatch = text.match(/^IMAGE:\s*(.+)$/im);
  const open = openMatch && isSafePublicUrl(openMatch[1]) ? openMatch[1].trim() : null;
  const image = imageMatch ? imageMatch[1].trim() : null;

  const extracted = extractIosActionsFromText(text, { allowActions, validSet: VALID_IOS_ACTIONS });
  const withoutActions = extracted.cleaned;
  const actions = extracted.actions;

  const cleaned = withoutActions
    .replace(/^OPEN:\s*\S+\s*$/gim, "")
    .replace(/^IMAGE:\s*.+$/gim, "")
    .trim();

  const habits = actions
    .filter((s) => s.action === "learn_habit" && typeof s.params?.habit === "string" && s.params.habit.trim())
    .map((s) => String(s.params.habit).trim());

  return {
    reply: cleaned || (extracted.found ? "" : text),
    extractedActions: extracted.found,
    open,
    actions,
    habits,
    media: image ? { kind: "image", url: `/api/image?prompt=${encodeURIComponent(image.slice(0, 350))}` } : null,
  };
}

async function runVisionAi(env, systemPrompt, prompt, imageDataUrl) {
  if (!env?.AI) return null;
  for (const model of VISION_MODELS) {
    try {
      if (model.mode === "openai") {
        const result = await env.AI.run(model.id, {
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: imageDataUrl } },
              ],
            },
          ],
          max_tokens: 900,
        });
        const { text, reasoning } = extractModelResponse(result);
        if (text) return { reply: text, reasoning, model: model.label };
      } else {
        const base64 = imageDataUrl.replace(/^data:image\/[^;]+;base64,/, "");
        const binary = atob(base64);
        const bytes = Array.from({ length: binary.length }, (_, i) => binary.charCodeAt(i));
        const result = await env.AI.run(model.id, {
          image: bytes,
          prompt: `${systemPrompt}\n\nUser: ${prompt}`,
          max_tokens: 700,
        });
        const { text, reasoning } = extractModelResponse(result);
        if (text) return { reply: text, reasoning, model: model.label };
      }
    } catch {
      // next vision model
    }
  }
  return null;
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }

  const localeRaw = String(body.locale || "").toLowerCase().split(/[-_]/)[0];
  const locale = UI_LANGUAGE_NAMES[localeRaw] ? localeRaw : "en";
  const mode = typeof body.mode === "string" ? body.mode : "auto";
  const isDirect = mode === "direct" || mode === "private";
  const deviceId = isDirect ? "" : normalizeDeviceUuid(body.deviceId || body.device);
  const image = typeof body.image === "string" && body.image.startsWith("data:image/") ? body.image : null;
  const rawPrompt = String(body.prompt ?? body.message ?? "").trim();
  const prompt =
    rawPrompt ||
    (image
      ? locale === "fr"
        ? "Décris et analyse cette image en détail."
        : "Describe and analyze this image in detail."
      : "");

  if (!prompt) {
    return Response.json({ error: "missing prompt" }, { status: 400 });
  }

  const kvMemory = deviceId ? await listMemories(context.env, deviceId) : [];
  const systemPrompt = buildSystemPrompt({
    locale,
    botId: typeof body.botId === "string" ? body.botId : "chef",
    localMemory: isDirect ? [] : body.memory,
    kvMemory,
    files: body.files,
    isDirect,
  });

  if (image) {
    const vision = await runVisionAi(context.env, systemPrompt, prompt, image);
    if (vision) {
      const extras = parseFinalExtras(vision.reply, !isPureThanksOrGreeting(prompt));
      return Response.json({
        reply: extras.reply || (locale === "fr" ? "Voici l’analyse de l’image." : "Here is the image analysis."),
        reasoning: vision.reasoning || "",
        toolLog: [{ tool: "vision", input: "image", status: "ok", ms: 0, summary: vision.model }],
        open: extras.open,
        actions: extras.actions,
        habits: extras.habits,
        media: null,
        files: [],
        sources: [],
        model: vision.model,
        mode,
        vision: true,
        local: false,
      });
    }
    return Response.json(
      {
        error: "vision unavailable",
        reply:
          locale === "fr"
            ? "Je n’ai pas pu analyser cette image pour le moment. Réessaie avec une photo plus légère."
            : "I couldn’t analyze this image right now. Please try again with a smaller photo.",
        model: "XA1 Vision",
        local: true,
      },
      { status: 502 },
    );
  }

  const smallTalk = isPureThanksOrGreeting(prompt);
  const history = Array.isArray(body.history)
    ? body.history
        .slice(-10)
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 1400) }))
    : [];

  const cleanUserPrompt = prompt.replace(/^\/web\s*/i, "").trim() || prompt;
  const ctx = {
    env: context.env,
    locale,
    deviceId,
    sources: [],
    files: [],
    actions: [],
    toolLog: [],
    media: null,
  };

  // Direct /web fast-path so explicit web queries always run web_search/web_fetch immediately
  const messages = [
    { role: "system", content: systemPrompt },
    ...history,
    {
      role: "user",
      content: cleanUserPrompt.slice(0, 4000),
    },
  ];

  if (Boolean(body.forceWeb) || /^\/web\b/i.test(prompt)) {
    const urlMatch = cleanUserPrompt.match(/https?:\/\/[^\s]+/i);
    const call = urlMatch
      ? { tool: "web_fetch", args: { url: urlMatch[0] } }
      : { tool: "web_search", args: { query: cleanUserPrompt, source: "auto" } };
    const r = await runToolCall(call, ctx);
    messages.push({
      role: "user",
      content: `[AUTO TOOL RESULT: ${r.tool}]\n${JSON.stringify(r.result).slice(0, 3500)}\nUse these live results to answer accurately and cite sources.`,
    });
  }

  const reasoningParts = [];
  let finalModel = "GPT-OSS 120B";
  let finalText = "";

  const MAX_TURNS = 4;
  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const chain = selectModelChain({
      mode: smallTalk && mode === "auto" ? "fast" : mode,
      prompt: cleanUserPrompt,
      isToolTurn: turn > 0,
    });
    const out = isDirect ? await callVeniceCascade(context.env, messages, chain) : await callModelChain(context.env, chain, messages);
    if (!out) break;
    finalModel = out.model;
    if (out.reasoning) reasoningParts.push(out.reasoning);

    const { calls, cleaned } = parseToolCalls(out.text);
    if (calls.length === 0 || turn === MAX_TURNS - 1 || smallTalk) {
      finalText = cleaned || out.text;
      break;
    }

    // Execute requested tools automatically in parallel (server-side, zero Run button)
    const results = await Promise.all(calls.map((c) => runToolCall(c, ctx)));
    messages.push({ role: "assistant", content: out.text.slice(0, 2000) });
    messages.push({
      role: "user",
      content:
        "[TOOL RESULTS — summarize clearly for the user without repeating TOOL_CALLS_JSON unless another tool is strictly required]\n" +
        results.map((r) => `- ${r.tool} (${r.status}, ${r.ms}ms): ${JSON.stringify(r.result).slice(0, 2200)}`).join("\n"),
    });
  }

  if (!finalText) {
    return Response.json(
      {
        error: "ai unavailable",
        reply:
          locale === "fr"
            ? "Le serveur IA est momentanément indisponible. Réessaie dans quelques secondes."
            : "The AI server is temporarily unavailable. Please try again in a few seconds.",
        model: "XA1",
        local: true,
      },
      { status: 503 },
    );
  }

  let extras = parseFinalExtras(finalText, !smallTalk);
  let allActions = smallTalk ? [] : [...ctx.actions, ...extras.actions].slice(0, 25);

  // Recovery: the model planned an iOS action (asks to open/launch/enable something) but the reply
  // ended up empty or without any action. Recover the plan from its reasoning, otherwise ask once more.
  const wantsAction =
    !smallTalk &&
    /\b(ouvre|ouvrir|lance|lancer|active|activer|d[ée]sactive|allume|mets|met|r[ée]gle|appelle|envoie|open|launch|enable|disable|turn on|turn off|set|call|send)\b/i.test(prompt);
  if (wantsAction && allActions.length === 0) {
    const fromReasoning = extractIosActionsFromText(reasoningParts.join("\n\n"), { allowActions: true, validSet: VALID_IOS_ACTIONS });
    if (fromReasoning.actions.length > 0) {
      allActions = fromReasoning.actions.slice(0, 25);
    } else {
      const retryMessages = [
        ...messages,
        { role: "assistant", content: String(finalText).slice(0, 1500) },
        {
          role: "user",
          content:
            "If the user asked for an action on their iOS device, call the tool now with exactly this format and nothing else:\nTOOL_CALLS_JSON:\n[{\"tool\":\"ios_actions\",\"args\":{\"steps\":[{\"action\":\"...\",\"params\":{}}]}}]",
        },
      ];
      const retry = isDirect ? null : await callModelChain(context.env, selectModelChain({ mode, prompt, isToolTurn: true }), retryMessages);
      if (retry?.text) {
        const rc = parseToolCalls(retry.text);
        const iosCalls = rc.calls.filter((c) => c.tool === "ios_actions");
        if (iosCalls.length > 0) {
          await Promise.all(iosCalls.map((c) => runToolCall(c, ctx)));
        }
        const re = parseFinalExtras(rc.cleaned || retry.text, true);
        allActions = [...ctx.actions, ...re.actions].slice(0, 25);
        if (retry.reasoning) reasoningParts.push(retry.reasoning);
        if (!extras.reply || /^[\s\[\]{}(),.;:]*$/.test(extras.reply)) extras = { ...extras, reply: re.reply };
      }
    }
    if (allActions.length > 0 && (!extras.reply || /^(Voici\.|Here you go\.)$/.test(extras.reply.trim()))) {
      extras = { ...extras, reply: "" };
    }
  }
  if (!extras.reply || (allActions.length > 0 && /^[\s\[\]{}(),.;:]*$/.test(extras.reply))) {
    extras.reply =
      allActions.length > 0
        ? locale === "fr"
          ? "C’est prêt : je lance l’action sur ton appareil iOS."
          : "Done — running the action on your iOS device."
        : locale === "fr"
          ? "Voici."
          : "Here you go.";
  }

  // Also persist any learned habits into KV memory if deviceId is valid
  if (deviceId && extras.habits.length > 0) {
    await Promise.all(extras.habits.map((h) => saveMemory(context.env, deviceId, h)));
  }

  // Deduplicate sources by URL
  const seenUrls = new Set();
  const sources = ctx.sources.filter((s) => {
    if (!s?.url || seenUrls.has(s.url)) return false;
    seenUrls.add(s.url);
    return true;
  }).slice(0, 6);

  return Response.json({
    reply: extras.reply,
    reasoning: reasoningParts.join("\n\n").slice(0, 4000),
    toolLog: ctx.toolLog,
    open: extras.open,
    actions: allActions,
    habits: extras.habits,
    media: ctx.media || extras.media,
    files: ctx.files,
    sources,
    model: finalModel,
    mode,
    privateMode: isDirect,
    local: false,
  });
}
