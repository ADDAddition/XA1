const TEXT_MODELS = [
  { label: "Llama 4 Scout", id: "@cf/meta/llama-4-scout-17b-16e-instruct" },
  { label: "Llama 3.3 70B", id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast" },
  { label: "Qwen 2.5 32B", id: "@cf/qwen/qwen2.5-32b-instruct" },
];

const VISION_MODELS = [
  { label: "Llama 4 Scout Vision", id: "@cf/meta/llama-4-scout-17b-16e-instruct", mode: "openai" },
  { label: "Llama 3.2 Vision", id: "@cf/meta/llama-3.2-11b-vision-instruct", mode: "openai" },
  { label: "LLaVA 1.5", id: "@cf/llava-hf/llava-1.5-7b-hf", mode: "llava" },
];

const VALID_ACTIONS = new Set([
  "sms", "sms_reply", "whatsapp", "call", "facetime", "email", "email_reply", "mail_search", "airdrop", "share_sheet",
  "reminder", "reminder_list", "calendar_event", "calendar_today", "note_create", "note_append", "note_find", "alarm", "timer", "stopwatch", "contacts_find",
  "wifi", "bluetooth", "cellular", "hotspot", "airplane", "vpn", "low_power", "dark_mode", "true_tone", "night_shift", "orientation_lock", "flashlight", "brightness", "volume", "silent_mode", "focus_mode", "dnd", "lock_screen", "battery_status", "vibrate", "device_info",
  "voice_control", "voiceover", "assistive_touch", "zoom", "screenshot", "speak", "dictate",
  "open_app", "open_url", "appstore_search", "maps", "current_location", "weather", "travel_time", "translate",
  "take_photo", "take_video", "record_audio", "media_control", "shazam", "scan_qr", "extract_text_ocr", "resize_image", "make_pdf",
  "clipboard_set", "clipboard_get", "file_save", "file_read", "ssh_run", "webhook", "url_fetch", "base64",
  "home_scene", "home_control", "health_log", "health_read", "workout_start",
  "run_shortcut", "wait", "notify", "alert", "choose_menu", "repeat", "if_condition", "learn_habit",
]);

function isSafePublicUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) {
      return false;
    }
    if (host.includes(":")) {
      // Block IPv6 loopback, unique local, link-local
      if (host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80") || host === "::") {
        return false;
      }
    }
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
      if (a === 10 || a === 127 || a === 0) return false;
      if (a === 169 && b === 254) return false;
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 192 && b === 168) return false;
      if (a === 100 && b >= 64 && b <= 127) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function stripHtml(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchPublicPage(url) {
  if (!isSafePublicUrl(url)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; XA1Bot/2.0; +https://xa1.ai)",
        accept: "text/html, text/plain, application/json;q=0.9",
      },
    });
    if (!res.ok) return null;
    if (!isSafePublicUrl(res.url || url)) return null;
    const raw = (await res.text()).slice(0, 60000);
    const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? stripHtml(titleMatch[1]).slice(0, 140) : new URL(url).hostname;
    const text = stripHtml(raw).slice(0, 3500);
    return { title, url: res.url || url, snippet: text.slice(0, 260), text };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function webSearch(query) {
  const clean = String(query || "").trim().slice(0, 240);
  if (!clean) return [];
  const results = [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(clean)}`, {
      signal: controller.signal,
      headers: {
        "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
        accept: "text/html",
      },
    });
    if (res.ok) {
      const html = await res.text();
      const linkRegex = /<a[^>]+class=['"]result-link['"][^>]+href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi;
      const snipRegex = /<td[^>]+class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/gi;
      const links = [...html.matchAll(linkRegex)];
      const snips = [...html.matchAll(snipRegex)];
      for (let i = 0; i < Math.min(5, links.length); i++) {
        let href = links[i][1];
        if (href.startsWith("//")) href = "https:" + href;
        try {
          const parsed = new URL(href);
          if (parsed.hostname.includes("duckduckgo.com") && parsed.searchParams.get("uddg")) {
            href = parsed.searchParams.get("uddg");
          }
        } catch {
          // keep href
        }
        if (!isSafePublicUrl(href)) continue;
        results.push({
          title: stripHtml(links[i][2]).slice(0, 140),
          url: href,
          snippet: snips[i] ? stripHtml(snips[i][1]).slice(0, 280) : "",
        });
      }
    }
  } catch {
    // fallback below
  } finally {
    clearTimeout(timer);
  }

  if (results.length === 0) {
    try {
      const ia = await fetch(
        `https://api.duckduckgo.com/?q=${encodeURIComponent(clean)}&format=json&no_html=1&skip_disambig=1`,
        { headers: { "user-agent": "XA1Bot/2.0" } },
      );
      if (ia.ok) {
        const d = await ia.json();
        if (d.AbstractText && d.AbstractURL && isSafePublicUrl(d.AbstractURL)) {
          results.push({ title: d.Heading || clean, url: d.AbstractURL, snippet: d.AbstractText.slice(0, 320) });
        }
        for (const t of (d.RelatedTopics || []).slice(0, 4)) {
          if (t && t.FirstURL && t.Text && isSafePublicUrl(t.FirstURL)) {
            results.push({ title: t.Text.slice(0, 90), url: t.FirstURL, snippet: t.Text.slice(0, 260) });
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return results;
}

function shouldSearchWeb(prompt, forceWeb) {
  if (forceWeb) return true;
  if (/^\/web\b/i.test(prompt)) return true;
  if (/https?:\/\/[^\s]+/i.test(prompt)) return true;
  return /\b(cherche sur le web|recherche web|search the web|actualit[eé]s?|news|aujourd['’]hui|today|prix actuel|cours du|m[eé]t[eé]o|weather|r[eé]sume ce lien|summarize this url|lis cette page|read this page|qui a gagn[eé]|score|dernier|derni[eè]re)\b/i.test(
    prompt,
  );
}

async function gatherWebContext(prompt, forceWeb) {
  const cleanPrompt = prompt.replace(/^\/web\s*/i, "").trim();
  if (!shouldSearchWeb(prompt, forceWeb)) return { sources: [], webText: "" };

  const urlMatch = cleanPrompt.match(/https?:\/\/[^\s<>"')]+/i);
  if (urlMatch && isSafePublicUrl(urlMatch[0])) {
    const page = await fetchPublicPage(urlMatch[0]);
    if (page) {
      return {
        sources: [{ title: page.title, url: page.url, snippet: page.snippet }],
        webText: `Fetched page (${page.url} — ${page.title}):\n${page.text}`,
      };
    }
  }

  const hits = await webSearch(cleanPrompt);
  if (hits.length === 0) return { sources: [], webText: "" };
  const webText = hits
    .map((h, i) => `[${i + 1}] ${h.title} (${h.url})\n${h.snippet}`)
    .join("\n\n");
  return { sources: hits, webText };
}

function extractText(result) {
  if (!result) return "";
  if (typeof result === "string") return result.trim();
  if (typeof result.response === "string") return result.response.trim();
  if (typeof result.description === "string") return result.description.trim();
  if (typeof result.result === "string") return result.result.trim();
  const choice = result?.choices?.[0]?.message?.content;
  if (typeof choice === "string") return choice.trim();
  return "";
}

function dataUrlToBytes(dataUrl) {
  const clean = String(dataUrl || "").replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");
  const binary = atob(clean);
  const arr = new Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    arr[i] = binary.charCodeAt(i);
  }
  return arr;
}

function sanitizeSteps(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, 25)) {
    if (!item || typeof item !== "object") continue;
    const action = String(item.action || "").trim();
    if (!VALID_ACTIONS.has(action)) continue;
    const params = {};
    if (item.params && typeof item.params === "object") {
      for (const [k, v] of Object.entries(item.params)) {
        if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
          params[k.slice(0, 40)] = typeof v === "string" ? v.slice(0, 500) : v;
        }
      }
    }
    out.push({ action, params });
  }
  return out;
}

function extractJsonAt(str, startIdx) {
  const open = str[startIdx];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = startIdx; i < str.length; i++) {
    const ch = str[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === "\\") { esc = true; continue; }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; continue; }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return { json: str.slice(startIdx, i + 1), end: i + 1 };
    }
  }
  return null;
}

function parseActionsBlocks(raw) {
  let text = String(raw || "");
  let actions = [];
  const marker = /ACTIONS_JSON\s*:?\s*(?:```(?:json)?\s*)?/gi;
  const spans = [];
  let m;
  while ((m = marker.exec(text)) !== null) {
    const after = m.index + m[0].length;
    const ch = text[after];
    if (ch !== "{" && ch !== "[") continue;
    const found = extractJsonAt(text, after);
    if (!found) continue;
    let end = found.end;
    const fence = text.slice(end).match(/^\s*```/);
    if (fence) end += fence[0].length;
    try {
      const parsed = JSON.parse(found.json);
      const steps = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.steps) ? parsed.steps : [];
      const clean = sanitizeSteps(steps);
      if (clean.length > 0) actions = clean;
      spans.push([m.index, end]);
    } catch {
      // ignore malformed block
    }
  }
  for (let i = spans.length - 1; i >= 0; i--) {
    text = text.slice(0, spans[i][0]) + text.slice(spans[i][1]);
  }
  return { text: text.trim(), actions };
}

function parseExtras(reply) {
  const { text, actions } = parseActionsBlocks(reply);
  const open = text.match(/^OPEN:\s*(.+)$/im)?.[1]?.trim() || null;
  const image = text.match(/^IMAGE:\s*(.+)$/im)?.[1]?.trim() || null;
  const cleaned = text
    .replace(/^OPEN:\s*.+$/gim, "")
    .replace(/^IMAGE:\s*.+$/gim, "")
    .trim();
  const habits = actions
    .filter((s) => s.action === "learn_habit" && typeof s.params?.habit === "string" && s.params.habit.trim())
    .map((s) => String(s.params.habit).trim());

  return {
    reply: cleaned || reply,
    open,
    actions,
    habits,
    media: image
      ? { kind: "image", url: `/api/image?prompt=${encodeURIComponent(image.slice(0, 350))}` }
      : null,
  };
}

const PROTOCOL_INSTRUCTIONS = `
IPHONE PROGRAMMING PROTOCOL (Sandbox XA1 v2):
When the user asks to control their iOS device, run a multi-step routine/macro, download an app, reply to an SMS/email, or teach you a personal habit, ALWAYS include a valid JSON block at the end of your reply prefixed with ACTIONS_JSON:
ACTIONS_JSON:
{"version":2,"steps":[{"action":"...","params":{...}}]}

Available actions (use exact names):
- Communication: sms {to,body}, sms_reply {to,body}, whatsapp {to,body}, call {number}, facetime {contact,video}, email {to,subject,body}, email_reply {subject,body}, mail_search {query}, airdrop {item}, share_sheet {text}
- Productivity: reminder {title}, reminder_list {list}, calendar_event {title,start}, calendar_today {}, note_create {title,body}, note_append {title,text}, note_find {query}, alarm {time,label}, timer {minutes}, stopwatch {command}, contacts_find {query}
- System: wifi {state}, bluetooth {state}, cellular {state}, hotspot {state}, airplane {state}, vpn {state}, low_power {state}, dark_mode {state}, true_tone {state}, night_shift {state}, orientation_lock {state}, flashlight {state}, brightness {level}, volume {level}, silent_mode {state}, focus_mode {name,state}, dnd {state}, lock_screen {}, battery_status {}, vibrate {}, device_info {}
- Accessibility & Screen: voice_control {state}, voiceover {state}, assistive_touch {state}, zoom {state}, screenshot {}, speak {text}, dictate {language}
- Apps & Navigation: open_app {app}, open_url {url}, appstore_search {term}, maps {destination}, current_location {}, weather {location}, travel_time {destination}, translate {text,to}
- Media/Camera/OCR: take_photo {camera}, take_video {}, record_audio {}, media_control {command}, shazam {}, scan_qr {}, extract_text_ocr {}, resize_image {width}, make_pdf {}
- Files & Dev: clipboard_set {text}, clipboard_get {}, file_save {path}, file_read {path}, ssh_run {host,command}, webhook {url,method}, url_fetch {url}, base64 {mode}
- Home & Health: home_scene {scene}, home_control {accessory,state}, health_log {type,value}, health_read {type}, workout_start {type}
- Logic & Habits: run_shortcut {name}, wait {seconds}, notify {title,body}, alert {title,message}, choose_menu {prompt}, repeat {count}, if_condition {check}, learn_habit {habit}

Special rules:
- If the user says "va télécharger <app>" / "download <app>", emit: appstore_search {term} -> wait {seconds:2} -> voice_control {state:"on"} -> speak {text:"Taper Obtenir" or "Tap Get"} -> wait {seconds:3} -> voice_control {state:"off"}, and mention they only confirm Face ID if iOS asks.
- If the user teaches a preference or routine, emit learn_habit {habit:"..."}.
- For normal questions or web research that do NOT ask to act on the iOS device, do NOT emit ACTIONS_JSON.
`;

function normalizeImage(raw) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith("data:image/")) return trimmed;
  // Allow raw base64 from iOS Shortcuts Base64 Encode action
  if (/^[A-Za-z0-9+/=\r\n]{64,}$/.test(trimmed)) {
    return `data:image/jpeg;base64,${trimmed.replace(/\s+/g, "")}`;
  }
  return null;
}

function buildShortcutSystem({ locale, context, memory, webText }) {
  const langRule =
    locale === "fr"
      ? "Reply in short, natural spoken French (1-3 sentences max) so Siri/iOS can speak it cleanly."
      : "Reply in short, natural spoken English (1-3 sentences max) so Siri/iOS can speak it cleanly.";
  const parts = [
    "You are XA1 running directly inside the iOS Sandbox XA1 shortcut (Siri / Action Button / Back Tap).",
    langRule,
    PROTOCOL_INSTRUCTIONS,
  ];
  if (context) {
    parts.push(`Device/shortcut context: ${String(context).slice(0, 800)}`);
  }
  if (Array.isArray(memory) && memory.length > 0) {
    parts.push(`User habits & memory: ${memory.slice(0, 15).map((m) => String(m).slice(0, 200)).join(" | ")}`);
  }
  if (webText) {
    parts.push(`Live web results:\n${webText}`);
  }
  return parts.join("\n\n");
}

function toSpeakable(text) {
  return String(text || "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 420);
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const locale = body.locale === "fr" ? "fr" : "en";
  const image = normalizeImage(body.image);
  const prompt =
    String(body.prompt ?? body.text ?? "").trim() ||
    (image
      ? locale === "fr"
        ? "Analyse cette capture d’écran et propose les prochaines actions iOS utiles."
        : "Analyze this screenshot and suggest the next useful iOS actions."
      : "");

  if (!prompt) {
    return Response.json({ ok: false, error: "missing prompt" }, { status: 400 });
  }

  const memory = Array.isArray(body.memory)
    ? body.memory
    : Array.isArray(body.habits)
      ? body.habits
      : [];

  const { sources, webText } = image ? { sources: [], webText: "" } : await gatherWebContext(prompt, false);
  const systemPrompt = buildShortcutSystem({
    locale,
    context: body.context,
    memory,
    webText,
  });

  if (image) {
    for (const model of VISION_MODELS) {
      try {
        const result =
          model.mode === "openai"
            ? await context.env.AI.run(model.id, {
                messages: [
                  { role: "system", content: systemPrompt },
                  {
                    role: "user",
                    content: [
                      { type: "text", text: prompt },
                      { type: "image_url", image_url: { url: image } },
                    ],
                  },
                ],
                max_tokens: 700,
              })
            : await context.env.AI.run(model.id, {
                image: dataUrlToBytes(image),
                prompt: `${systemPrompt}\n\nUser: ${prompt}`,
                max_tokens: 512,
              });
        const text = extractText(result);
        if (text) {
          const extras = parseExtras(text);
          return Response.json({
            ok: true,
            reply: extras.reply,
            speak: toSpeakable(extras.reply),
            actions: extras.actions,
            habits: extras.habits,
            sources: [],
            model: model.label,
            vision: true,
          });
        }
      } catch {
        // try next vision model
      }
    }
    return Response.json({ ok: false, error: "vision unavailable" }, { status: 502 });
  }

  for (const model of TEXT_MODELS) {
    try {
      const result = await context.env.AI.run(model.id, {
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt.slice(0, 3000) },
        ],
        max_tokens: 800,
      });
      const text = extractText(result);
      if (text) {
        const extras = parseExtras(text);
        return Response.json({
          ok: true,
          reply: extras.reply,
          speak: toSpeakable(extras.reply),
          actions: extras.actions,
          habits: extras.habits,
          sources,
          model: model.label,
          vision: false,
        });
      }
    } catch {
      // try next text model
    }
  }

  return Response.json({ ok: false, error: "ai unavailable" }, { status: 503 });
}
