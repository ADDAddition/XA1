// Free server-side tools for XA1 Agent (SSRF-safe, short timeouts, zero paid API keys).
import { computeStats, convertUnit, encodeOrHash, evaluateMath, formatTimezone } from "./compute.js";
import { deleteMemory, listMemories, saveMemory } from "./memory-kv.js";
import { generateQrSvg } from "./qr.js";

const FETCH_TIMEOUT_MS = 6500;
const UA = "Mozilla/5.0 (compatible; XA1-Agent/2.0; +https://xa1.ai)";

export const VALID_IOS_ACTIONS = new Set([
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

export function isSafePublicUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) return false;
    if (host.includes(":")) {
      if (host === "::1" || host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("::ffff:")) return false;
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

async function fetchWithTimeout(url, opts = {}, ms = FETCH_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal, headers: { "user-agent": UA, ...(opts.headers || {}) } });
  } finally {
    clearTimeout(timer);
  }
}

function stripHtml(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function searchDuckDuckGo(query) {
  try {
    const res = await fetchWithTimeout("https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query));
    if (!res.ok) return [];
    const html = await res.text();
    const out = [];
    const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = re.exec(html)) !== null && out.length < 5) {
      let href = m[1];
      const uddg = href.match(/[?&]uddg=([^&]+)/);
      if (uddg) href = decodeURIComponent(uddg[1]);
      if (!isSafePublicUrl(href)) continue;
      const title = stripHtml(m[2]).slice(0, 140);
      const after = html.slice(m.index, m.index + 1100);
      const snipM = after.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>|class="result__snippet"[^>]*>([\s\S]*?)<\/div>/i);
      const snippet = stripHtml(snipM?.[1] || snipM?.[2] || "").slice(0, 260);
      if (title) out.push({ title, url: href, snippet, source: "DuckDuckGo" });
    }
    return out;
  } catch {
    return [];
  }
}

async function searchWikipedia(query, locale) {
  try {
    const lang = locale === "fr" ? "fr" : "en";
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.query?.search || []).slice(0, 3).map((item) => ({
      title: item.title,
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, "_"))}`,
      snippet: stripHtml(item.snippet || "").slice(0, 260),
      source: "Wikipedia",
    }));
  } catch {
    return [];
  }
}

async function searchGitHub(query) {
  try {
    const res = await fetchWithTimeout("https://api.github.com/search/repositories?q=" + encodeURIComponent(query) + "&per_page=4", {
      headers: { accept: "application/vnd.github+json" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.items || []).slice(0, 4).map((r) => ({
      title: r.full_name + " (★ " + r.stargazers_count + ")",
      url: r.html_url,
      snippet: String(r.description || "").slice(0, 220),
      source: "GitHub",
    }));
  } catch {
    return [];
  }
}

async function searchHackerNews(query) {
  try {
    const res = await fetchWithTimeout("https://hn.algolia.com/api/v1/search?query=" + encodeURIComponent(query) + "&hitsPerPage=4");
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.hits || [])
      .filter((h) => h.title)
      .slice(0, 4)
      .map((h) => ({
        title: h.title,
        url: h.url || "https://news.ycombinator.com/item?id=" + h.objectID,
        snippet: `Points: ${h.points ?? 0}, comments: ${h.num_comments ?? 0}`,
        source: "HackerNews",
      }));
  } catch {
    return [];
  }
}

async function searchArxiv(query) {
  try {
    const res = await fetchWithTimeout("https://export.arxiv.org/api/query?search_query=all:" + encodeURIComponent(query) + "&max_results=3");
    if (!res.ok) return [];
    const xml = await res.text();
    const out = [];
    const entries = xml.split("<entry>").slice(1, 4);
    for (const e of entries) {
      const title = stripHtml((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "").slice(0, 140);
      const id = stripHtml((e.match(/<id>([\s\S]*?)<\/id>/) || [])[1] || "");
      const sum = stripHtml((e.match(/<summary>([\s\S]*?)<\/summary>/) || [])[1] || "").slice(0, 240);
      if (title && isSafePublicUrl(id)) out.push({ title, url: id, snippet: sum, source: "arXiv" });
    }
    return out;
  } catch {
    return [];
  }
}

export async function toolWebSearch({ query, source = "auto" }, ctx) {
  const q = String(query || "").trim().slice(0, 220);
  if (!q) return { error: "missing query" };
  const s = String(source || "auto").toLowerCase();
  const tasks = [];
  if (s === "github" || (s === "auto" && /\b(github|repo|open source|library|npm|pip)\b/i.test(q))) tasks.push(searchGitHub(q));
  if (s === "arxiv" || (s === "auto" && /\b(arxiv|paper|research paper|étude scientifique)\b/i.test(q))) tasks.push(searchArxiv(q));
  if (s === "hn" || s === "hackernews") tasks.push(searchHackerNews(q));
  if (s === "wikipedia") tasks.push(searchWikipedia(q, ctx.locale));
  if (tasks.length === 0 || s === "auto" || s === "web") {
    tasks.push(searchDuckDuckGo(q));
    tasks.push(searchWikipedia(q, ctx.locale));
  }
  const results = (await Promise.all(tasks)).flat().slice(0, 6);
  for (const r of results.slice(0, 4)) ctx.sources.push({ title: r.title, url: r.url });
  return { query: q, count: results.length, results };
}

export async function toolWebFetch({ url }, ctx) {
  const raw = String(url || "").trim();
  if (!isSafePublicUrl(raw)) return { error: "URL blocked or invalid" };
  const res = await fetchWithTimeout(raw, { redirect: "follow" });
  if (!res.ok) return { error: "HTTP " + res.status };
  const ct = (res.headers.get("content-type") || "").toLowerCase();
  if (!ct.includes("text/") && !ct.includes("json") && !ct.includes("xml")) return { error: "Unsupported content-type: " + ct };
  const body = (await res.text()).slice(0, 120_000);
  const titleM = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = stripHtml(titleM?.[1] || raw).slice(0, 140);
  const text = stripHtml(body).slice(0, 3200);
  ctx.sources.push({ title, url: raw });
  return { url: raw, title, excerpt: text };
}

const WMO_FR = {
  0: "Ciel dégagé", 1: "Plutôt dégagé", 2: "Partiellement nuageux", 3: "Couvert",
  45: "Brouillard", 48: "Brouillard givrant", 51: "Bruine légère", 53: "Bruine", 55: "Bruine dense",
  61: "Pluie légère", 63: "Pluie modérée", 65: "Forte pluie", 71: "Neige légère", 73: "Neige modérée", 75: "Forte neige",
  80: "Averses légères", 81: "Averses", 82: "Fortes averses", 95: "Orage",
};
const WMO_EN = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Rime fog", 51: "Light drizzle", 53: "Drizzle", 55: "Dense drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow",
  80: "Light showers", 81: "Showers", 82: "Heavy showers", 95: "Thunderstorm",
};

export async function toolWeather({ city }, ctx) {
  const q = String(city || "Montreal").trim().slice(0, 80);
  const geoRes = await fetchWithTimeout("https://geocoding-api.open-meteo.com/v1/search?count=1&language=" + (ctx.locale === "fr" ? "fr" : "en") + "&name=" + encodeURIComponent(q));
  if (!geoRes.ok) return { error: "Geocoding failed" };
  const geo = await geoRes.json();
  const place = geo?.results?.[0];
  if (!place) return { error: "City not found: " + q };
  const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=3`;
  const wRes = await fetchWithTimeout(wUrl);
  if (!wRes.ok) return { error: "Weather API failed" };
  const w = await wRes.json();
  const wmo = ctx.locale === "fr" ? WMO_FR : WMO_EN;
  const cur = w.current || {};
  const daily = (w.daily?.time || []).map((day, idx) => ({
    day,
    minC: w.daily.temperature_2m_min?.[idx],
    maxC: w.daily.temperature_2m_max?.[idx],
    precipPct: w.daily.precipitation_probability_max?.[idx],
    condition: wmo[w.daily.weather_code?.[idx]] || String(w.daily.weather_code?.[idx] ?? ""),
  }));
  ctx.sources.push({ title: "Open-Meteo · " + place.name, url: "https://open-meteo.com/" });
  return {
    location: [place.name, place.admin1, place.country].filter(Boolean).join(", "),
    timezone: w.timezone,
    current: {
      tempC: cur.temperature_2m,
      feelsLikeC: cur.apparent_temperature,
      humidityPct: cur.relative_humidity_2m,
      windKmh: cur.wind_speed_10m,
      condition: wmo[cur.weather_code] || String(cur.weather_code ?? ""),
    },
    forecast3d: daily,
  };
}

const COIN_MAP = {
  btc: "bitcoin", bitcoin: "bitcoin", eth: "ethereum", ethereum: "ethereum",
  sol: "solana", solana: "solana", doge: "dogecoin", dogecoin: "dogecoin",
  xrp: "ripple", ada: "cardano", ltc: "litecoin", usdc: "usd-coin", bnb: "binancecoin",
};

export async function toolFinanceRates({ type = "auto", from = "USD", to = "CAD", amount = 1, coin = "" }, ctx) {
  const t = String(type || "auto").toLowerCase();
  const coinKey = String(coin || (COIN_MAP[String(from).toLowerCase()] ? from : "")).toLowerCase();
  const isCrypto = t === "crypto" || Boolean(COIN_MAP[coinKey]);

  if (isCrypto) {
    const id = COIN_MAP[coinKey] || coinKey || "bitcoin";
    const vs = String(to || "usd").toLowerCase();
    const vsList = ["usd", "cad", "eur"].includes(vs) ? vs + ",usd,cad" : "usd,cad,eur";
    const res = await fetchWithTimeout(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=${encodeURIComponent(vsList)}&include_24hr_change=true`);
    if (res.ok) {
      const data = await res.json();
      if (data?.[id]) {
        ctx.sources.push({ title: "CoinGecko · " + id, url: "https://www.coingecko.com/en/coins/" + id });
        return { kind: "crypto", coin: id, prices: data[id] };
      }
    }
    return { error: "Crypto price unavailable for " + id };
  }

  const base = String(from || "USD").toUpperCase().slice(0, 5);
  const target = String(to || "CAD").toUpperCase().slice(0, 5);
  const amt = Number(amount) || 1;
  const res = await fetchWithTimeout(`https://api.frankfurter.app/latest?amount=${encodeURIComponent(amt)}&from=${encodeURIComponent(base)}&to=${encodeURIComponent(target)}`);
  if (!res.ok) return { error: "FX API failed (" + res.status + ")" };
  const data = await res.json();
  ctx.sources.push({ title: "Frankfurter / ECB · " + base + "/" + target, url: "https://www.frankfurter.app/" });
  return { kind: "fx", date: data.date, amount: amt, from: base, rates: data.rates };
}

const DEFAULT_FEEDS = {
  fr: "https://ici.radio-canada.ca/rss/4159",
  tech: "https://hnrss.org/frontpage",
  en: "https://feeds.bbci.co.uk/news/world/rss.xml",
};

export async function toolNewsRss({ topic = "", url = "" }, ctx) {
  let feedUrl = String(url || "").trim();
  if (!feedUrl) {
    const tp = String(topic || "").trim();
    if (/\b(tech|ai|ia|code|startup|crypto)\b/i.test(tp)) feedUrl = DEFAULT_FEEDS.tech;
    else if (tp) {
      const hl = ctx.locale === "fr" ? "fr-CA&gl=CA&ceid=CA:fr" : "en-US&gl=US&ceid=US:en";
      feedUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(tp)}&hl=${hl}`;
    } else {
      feedUrl = ctx.locale === "fr" ? DEFAULT_FEEDS.fr : DEFAULT_FEEDS.en;
    }
  }
  if (!isSafePublicUrl(feedUrl)) return { error: "Feed URL blocked" };
  const res = await fetchWithTimeout(feedUrl);
  if (!res.ok) return { error: "RSS HTTP " + res.status };
  const xml = (await res.text()).slice(0, 120_000);
  const items = [];
  const parts = xml.split(/<item[\s>]|<entry[\s>]/i).slice(1, 7);
  for (const part of parts) {
    const title = stripHtml((part.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i) || [])[1] || "").slice(0, 160);
    const link = stripHtml((part.match(/<link[^>]*href="([^"]+)"/i) || part.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || "");
    const pub = stripHtml((part.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>|<updated[^>]*>([\s\S]*?)<\/updated>/i) || [])[1] || "").slice(0, 40);
    if (title) items.push({ title, url: isSafePublicUrl(link) ? link : "", published: pub });
  }
  if (items[0]?.url) ctx.sources.push({ title: items[0].title.slice(0, 60), url: items[0].url });
  return { feed: feedUrl, count: items.length, items };
}

export async function toolCompute(args) {
  const op = String(args.op || (args.expression ? "math" : args.from && args.to ? "convert" : args.timezone ? "timezone" : args.numbers ? "stats" : "math")).toLowerCase();
  if (op === "math") return { op, expression: args.expression, result: evaluateMath(args.expression) };
  if (op === "convert") return { op, value: args.value, from: args.from, to: args.to, result: convertUnit(args.value, args.from, args.to) };
  if (op === "timezone" || op === "time") return { op: "timezone", timezone: args.timezone || "America/Toronto", formatted: formatTimezone(args.timezone || "America/Toronto", args.date) };
  if (op === "stats") return { op, ...computeStats(args.numbers) };
  if (["base64_encode", "base64_decode", "url_encode", "url_decode", "sha256"].includes(op)) {
    return { op, result: await encodeOrHash(op, args.text) };
  }
  return { error: "Unknown compute op: " + op };
}

const MIME_BY_EXT = {
  md: "text/markdown;charset=utf-8",
  csv: "text/csv;charset=utf-8",
  json: "application/json;charset=utf-8",
  ics: "text/calendar;charset=utf-8",
  html: "text/html;charset=utf-8",
  txt: "text/plain;charset=utf-8",
  svg: "image/svg+xml;charset=utf-8",
};

export function toolCreateFile({ name = "document.txt", kind = "", content = "" }, ctx) {
  const k = String(kind || "").toLowerCase();
  if (k === "qr" || name.toLowerCase().endsWith(".qr")) {
    const svg = generateQrSvg(content || name);
    const fileName = name.toLowerCase().endsWith(".svg") ? name : "qr-code.svg";
    ctx.files.push({ name: fileName, mime: MIME_BY_EXT.svg, content: svg, isSvg: true });
    return { ok: true, name: fileName, kind: "qr_svg" };
  }
  const safeName = String(name || "file.txt").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 80);
  const ext = (safeName.split(".").pop() || "txt").toLowerCase();
  const mime = MIME_BY_EXT[ext] || MIME_BY_EXT.txt;
  const body = String(content || "").slice(0, 30_000);
  ctx.files.push({ name: safeName, mime, content: body });
  return { ok: true, name: safeName, bytes: body.length };
}

export async function runToolCall(call, ctx) {
  const t0 = Date.now();
  const tool = String(call.tool || "").trim();
  const args = call.args && typeof call.args === "object" ? call.args : {};
  const inputSummary = JSON.stringify(args).slice(0, 120);
  try {
    let result;
    if (tool === "web_search") result = await toolWebSearch(args, ctx);
    else if (tool === "web_fetch") result = await toolWebFetch(args, ctx);
    else if (tool === "weather") result = await toolWeather(args, ctx);
    else if (tool === "finance_rates") result = await toolFinanceRates(args, ctx);
    else if (tool === "news_rss") result = await toolNewsRss(args, ctx);
    else if (tool === "compute") result = await toolCompute(args);
    else if (tool === "memory_save") {
      const saved = await saveMemory(ctx.env, ctx.deviceId, args.text || args.fact || args.habit);
      result = saved ? { ok: true, saved } : { error: "valid deviceId and text required" };
    } else if (tool === "memory_list") {
      const items = await listMemories(ctx.env, ctx.deviceId);
      result = { count: items.length, items };
    } else if (tool === "memory_delete") {
      const ok = await deleteMemory(ctx.env, ctx.deviceId, args.id);
      result = { ok };
    } else if (tool === "generate_image") {
      const prompt = String(args.prompt || "").trim().slice(0, 350);
      if (!prompt) result = { error: "missing prompt" };
      else {
        ctx.media = { kind: "image", url: "/api/image?prompt=" + encodeURIComponent(prompt) };
        result = { ok: true, url: ctx.media.url };
      }
    } else if (tool === "create_file") {
      result = toolCreateFile(args, ctx);
    } else if (tool === "ios_actions") {
      const steps = (Array.isArray(args.steps) ? args.steps : [])
        .filter((s) => s && typeof s.action === "string" && VALID_IOS_ACTIONS.has(s.action))
        .slice(0, 20)
        .map((s) => ({ action: s.action, params: s.params && typeof s.params === "object" ? s.params : {} }));
      ctx.actions.push(...steps);
      result = { ok: true, queuedSteps: steps.length };
    } else {
      result = { error: "Unknown tool: " + tool };
    }
    const status = result?.error ? "error" : "ok";
    const ms = Date.now() - t0;
    const summary = JSON.stringify(result).slice(0, 180);
    ctx.toolLog.push({ tool, input: inputSummary, status, ms, summary });
    return { tool, status, ms, result };
  } catch (err) {
    const ms = Date.now() - t0;
    const msg = String(err?.message || err).slice(0, 160);
    ctx.toolLog.push({ tool, input: inputSummary, status: "error", ms, summary: msg });
    return { tool, status: "error", ms, result: { error: msg } };
  }
}
