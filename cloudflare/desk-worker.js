const rooms = new Map();

function room(code) {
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

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors() });
    }
    if (request.method === "GET") {
      const current = room(url.searchParams.get("code"));
      return json(current || { error: "missing code" }, current ? 200 : 400);
    }
    const body = await request.json().catch(() => ({}));
    const current = room(body.code);
    if (!current) return json({ error: "missing code" }, 400);
    if (body.action === "offer") {
      current.offer = body.sdp;
      current.answer = null;
      current.hostCandidates = [];
      current.viewerCandidates = [];
    } else if (body.action === "answer") {
      current.answer = body.sdp;
    } else if (body.action === "candidate" && body.candidate) {
      const list = body.role === "host" ? current.hostCandidates : current.viewerCandidates;
      list.push(body.candidate);
    }
    return json({ ok: true, code: current.code, offer: current.offer, answer: current.answer });
  },
};

function cors() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type",
    "access-control-allow-methods": "GET,POST,OPTIONS",
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...cors() },
  });
}
