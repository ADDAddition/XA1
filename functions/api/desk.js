const rooms = new Map();

function getRoom(code) {
  const key = String(code || "").trim().toUpperCase();
  if (!key) return null;
  if (!rooms.has(key)) {
    rooms.set(key, {
      code: key,
      offer: null,
      answer: null,
      hostCandidates: [],
      viewerCandidates: [],
    });
  }
  return rooms.get(key);
}

function json(data, status = 200) {
  return Response.json(data, { status });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const room = getRoom(url.searchParams.get("code"));
  if (!room) return json({ error: "missing code" }, 400);
  return json(room);
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  const room = getRoom(body.code);
  if (!room) return json({ error: "missing code" }, 400);
  const action = body.action || "create";
  if (action === "offer") {
    room.offer = body.sdp;
    room.answer = null;
    room.hostCandidates = [];
    room.viewerCandidates = [];
  } else if (action === "answer") {
    room.answer = body.sdp;
  } else if (action === "candidate" && body.candidate) {
    const list = body.role === "host" ? room.hostCandidates : room.viewerCandidates;
    list.push(body.candidate);
  } else if (action === "reset") {
    rooms.delete(room.code);
    return json({ ok: true, reset: true });
  }
  return json({ ok: true, code: room.code, offer: room.offer, answer: room.answer });
}
