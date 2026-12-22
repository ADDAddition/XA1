// Per-user persistent memory in XA1_DESK_KV, strictly isolated by random UUID v4.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MEM_TTL = 60 * 60 * 24 * 365;
const MAX_MEMORIES = 50;
const memFallback = new Map();

export function normalizeDeviceUuid(raw) {
  const s = String(raw || "").trim().toLowerCase();
  return UUID_RE.test(s) ? s : "";
}

export async function listMemories(env, deviceId) {
  const id = normalizeDeviceUuid(deviceId);
  if (!id) return [];
  if (env?.XA1_DESK_KV) {
    const raw = await env.XA1_DESK_KV.get("mem:" + id);
    if (!raw) return [];
    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }
  return memFallback.get(id) || [];
}

async function writeMemories(env, id, list) {
  const trimmed = list.slice(0, MAX_MEMORIES);
  if (env?.XA1_DESK_KV) {
    if (trimmed.length === 0) await env.XA1_DESK_KV.delete("mem:" + id);
    else await env.XA1_DESK_KV.put("mem:" + id, JSON.stringify(trimmed), { expirationTtl: MEM_TTL });
    return;
  }
  memFallback.set(id, trimmed);
}

export async function saveMemory(env, deviceId, text) {
  const id = normalizeDeviceUuid(deviceId);
  const clean = String(text || "").trim().slice(0, 300);
  if (!id || !clean) return null;
  const current = await listMemories(env, id);
  const exists = current.find((m) => m.text.toLowerCase() === clean.toLowerCase());
  if (exists) return exists;
  const item = { id: "m_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: clean, at: Date.now() };
  await writeMemories(env, id, [item, ...current]);
  return item;
}

export async function deleteMemory(env, deviceId, memId) {
  const id = normalizeDeviceUuid(deviceId);
  if (!id) return false;
  const current = await listMemories(env, id);
  const next = memId === "*" ? [] : current.filter((m) => m.id !== memId);
  if (next.length === current.length && memId !== "*") return false;
  await writeMemories(env, id, next);
  return true;
}
