const memoryRooms = new Map();
const ROOM_TTL_SECONDS = 3600;

function normalizeCode(code) {
  return String(code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
}

function emptyRoom(code) {
  return {
    code,
    offer: null,
    answer: null,
    hostCandidates: [],
    viewerCandidates: [],
    updatedAt: Date.now(),
  };
}

async function loadRoom(env, code) {
  const key = normalizeCode(code);
  if (!key) return null;
  if (env?.XA1_DESK_KV) {
    const raw = await env.XA1_DESK_KV.get(`desk:${key}`);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        return emptyRoom(key);
      }
    }
    return emptyRoom(key);
  }
  if (!memoryRooms.has(key)) {
    memoryRooms.set(key, emptyRoom(key));
  }
  return memoryRooms.get(key);
}

async function saveRoom(env, room) {
  room.updatedAt = Date.now();
  if (env?.XA1_DESK_KV) {
    await env.XA1_DESK_KV.put(`desk:${room.code}`, JSON.stringify(room), {
      expirationTtl: ROOM_TTL_SECONDS,
    });
    return;
  }
  memoryRooms.set(room.code, room);
}

async function deleteRoom(env, code) {
  const key = normalizeCode(code);
  if (!key) return;
  if (env?.XA1_DESK_KV) {
    await env.XA1_DESK_KV.delete(`desk:${key}`);
    return;
  }
  memoryRooms.delete(key);
}

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const code = normalizeCode(url.searchParams.get("code"));
  if (!code) return json({ error: "missing code" }, 400);
  const room = await loadRoom(context.env, code);
  return json(room);
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  const code = normalizeCode(body.code);
  if (!code) return json({ error: "missing code" }, 400);

  const action = String(body.action || "create");
  if (action === "reset") {
    await deleteRoom(context.env, code);
    return json({ ok: true, code, reset: true });
  }

  const room = await loadRoom(context.env, code);
  if (action === "offer") {
    room.offer = body.sdp ?? null;
    room.answer = null;
    room.hostCandidates = [];
    room.viewerCandidates = [];
  } else if (action === "answer") {
    room.answer = body.sdp ?? null;
  } else if (action === "candidate" && body.candidate) {
    const list = body.role === "host" ? room.hostCandidates : room.viewerCandidates;
    list.push(body.candidate);
    if (list.length > 64) list.splice(0, list.length - 64);
  }

  await saveRoom(context.env, room);
  return json({
    ok: true,
    code: room.code,
    offer: room.offer,
    answer: room.answer,
    hostCandidates: room.hostCandidates,
    viewerCandidates: room.viewerCandidates,
  });
}
