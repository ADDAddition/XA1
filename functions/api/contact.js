function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    return json({ error: "invalid json" }, 400);
  }

  const name = String(body.name ?? "").trim().slice(0, 120);
  const email = String(body.email ?? "").trim().slice(0, 200);
  const subject = String(body.subject ?? "").trim().slice(0, 200);
  const message = String(body.message ?? "").trim().slice(0, 4000);
  const locale = body.locale === "fr" ? "fr" : "en";

  if (!name || !email || !subject || !message) {
    return json({ error: "missing required fields" }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "invalid email" }, 400);
  }

  const id = `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const record = {
    id,
    name,
    email,
    subject,
    message,
    locale,
    createdAt: new Date().toISOString(),
  };

  if (context.env?.XA1_DESK_KV) {
    await context.env.XA1_DESK_KV.put(`contact:${id}`, JSON.stringify(record));
  }

  return json({ ok: true, id });
}
