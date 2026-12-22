// /api/queue — background action queue for the "Sandbox XA1" shortcut.
// POST /api/queue            { deviceId, steps, label? }  -> enqueue steps
// GET  /api/queue?device=ID  -> returns pending steps (Sandbox XA1 v2 format) and dequeues them
// GET  /api/queue?device=ID&peek=1 -> same, without dequeuing
// DELETE /api/queue?device=ID -> clears the queue
// Storage: XA1_DESK_KV, key queue:<deviceId>, TTL 24h.

const QUEUE_TTL_SECONDS = 86400;
const MAX_STEPS = 100;
const VALID_ACTIONS = new Set(["sms","sms_reply","whatsapp","call","facetime","email","email_reply","mail_search","airdrop","share_sheet","reminder","reminder_list","calendar_event","calendar_today","note_create","note_append","note_find","alarm","timer","stopwatch","contacts_find","wifi","bluetooth","cellular","hotspot","airplane","vpn","low_power","dark_mode","true_tone","night_shift","orientation_lock","flashlight","brightness","volume","silent_mode","focus_mode","dnd","lock_screen","battery_status","vibrate","device_info","voice_control","voiceover","assistive_touch","zoom","screenshot","speak","dictate","open_app","open_url","appstore_search","maps","current_location","weather","travel_time","translate","take_photo","take_video","record_audio","media_control","shazam","scan_qr","extract_text_ocr","resize_image","make_pdf","clipboard_set","clipboard_get","file_save","file_read","ssh_run","webhook","url_fetch","base64","home_scene","home_control","health_log","health_read","workout_start","run_shortcut","wait","notify","alert","choose_menu","repeat","if_condition","learn_habit"]);
const memoryQueues = new Map();

// Device ids are random UUIDs (crypto.randomUUID, 122 bits of entropy), unique per user.
// Anything else (short, predictable or shared ids) is rejected so nobody can target another queue.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function normalizeDevice(id) {
  const value = String(id || "").trim().toLowerCase();
  return UUID_RE.test(value) ? value : "";
}

function sanitizeSteps(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, 50)) {
    if (!item || typeof item !== "object") continue;
    const action = String(item.action ?? "").trim();
    if (!VALID_ACTIONS.has(action)) continue;
    const params = {};
    const src = item.params && typeof item.params === "object" ? item.params : {};
    for (const [k, v] of Object.entries(src)) {
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
        params[k.slice(0, 40)] = typeof v === "string" ? v.slice(0, 500) : v;
      }
    }
    out.push({ action, params });
  }
  return out;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
    },
  });
}

async function loadQueue(env, device) {
  if (env?.XA1_DESK_KV) {
    const raw = await env.XA1_DESK_KV.get("queue:" + device);
    if (!raw) return { jobs: [] };
    try {
      const parsed = JSON.parse(raw);
      return { jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [] };
    } catch {
      return { jobs: [] };
    }
  }
  return memoryQueues.get(device) || { jobs: [] };
}

async function saveQueue(env, device, queue) {
  if (env?.XA1_DESK_KV) {
    if (queue.jobs.length === 0) {
      await env.XA1_DESK_KV.delete("queue:" + device);
    } else {
      await env.XA1_DESK_KV.put("queue:" + device, JSON.stringify(queue), {
        expirationTtl: QUEUE_TTL_SECONDS,
      });
    }
    return;
  }
  memoryQueues.set(device, queue);
}

function payload(device, jobs) {
  const steps = [];
  for (const job of jobs) {
    for (const step of job.steps || []) steps.push(step);
  }
  return {
    version: 2,
    return_url: "https://xa1.ai/app",
    device,
    count: steps.length,
    jobs: jobs.length,
    labels: jobs.map((j) => j.label).filter(Boolean),
    steps,
  };
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
      "access-control-allow-headers": "content-type",
    },
  });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  if (url.searchParams.get("new") === "1") {
    return json({ deviceId: crypto.randomUUID() });
  }
  const device = normalizeDevice(url.searchParams.get("device") || url.searchParams.get("deviceId"));
  if (!device) return json({ error: "invalid device: a random UUID is required" }, 400);
  const queue = await loadQueue(context.env, device);
  const out = payload(device, queue.jobs);
  const peek = url.searchParams.get("peek") === "1";
  if (!peek && queue.jobs.length > 0) {
    await saveQueue(context.env, device, { jobs: [] });
  }
  out.dequeued = !peek && queue.jobs.length > 0;
  return json(out);
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  if (body.action === "register") {
    return json({ deviceId: crypto.randomUUID() });
  }
  const device = normalizeDevice(body.deviceId || body.device);
  if (!device) return json({ error: "invalid deviceId: a random UUID is required" }, 400);
  const steps = sanitizeSteps(body.steps);
  if (steps.length === 0) return json({ error: "no valid steps" }, 400);
  const label = String(body.label || "").slice(0, 120);
  const queue = await loadQueue(context.env, device);
  queue.jobs.push({ id: Date.now().toString(36), label, steps, at: Date.now() });
  let total = queue.jobs.reduce((n, j) => n + (j.steps?.length || 0), 0);
  while (total > MAX_STEPS && queue.jobs.length > 1) {
    total -= queue.jobs.shift().steps.length;
  }
  await saveQueue(context.env, device, queue);
  return json({ ok: true, device, queued: steps.length, pending: total, jobs: queue.jobs.length });
}

export async function onRequestDelete(context) {
  const url = new URL(context.request.url);
  const device = normalizeDevice(url.searchParams.get("device") || url.searchParams.get("deviceId"));
  if (!device) return json({ error: "invalid device: a random UUID is required" }, 400);
  await saveQueue(context.env, device, { jobs: [] });
  return json({ ok: true, device, cleared: true });
}
