// /api/memory — per-user UUID-isolated persistent memory backed by XA1_DESK_KV.
import { deleteMemory, listMemories, normalizeDeviceUuid, saveMemory } from "../_lib/memory-kv.js";

function json(data, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const device = normalizeDeviceUuid(url.searchParams.get("device"));
  if (!device) return json({ error: "invalid device UUID" }, 400);
  const items = await listMemories(context.env, device);
  return json({ device, count: items.length, items });
}

export async function onRequestPost(context) {
  let body = {};
  try { body = await context.request.json(); } catch { body = {}; }
  const device = normalizeDeviceUuid(body.deviceId || body.device);
  if (!device) return json({ error: "invalid device UUID" }, 400);
  const saved = await saveMemory(context.env, device, body.text);
  if (!saved) return json({ error: "missing text" }, 400);
  const items = await listMemories(context.env, device);
  return json({ ok: true, saved, count: items.length, items });
}

export async function onRequestDelete(context) {
  const url = new URL(context.request.url);
  const device = normalizeDeviceUuid(url.searchParams.get("device"));
  const id = url.searchParams.get("id") || "*";
  if (!device) return json({ error: "invalid device UUID" }, 400);
  const ok = await deleteMemory(context.env, device, id);
  const items = await listMemories(context.env, device);
  return json({ ok, count: items.length, items });
}
