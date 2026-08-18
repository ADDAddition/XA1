const XA1_AGENT_API = "https://api.xa1.ai/agent";

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    body = {};
  }
  const prompt = String(body.prompt ?? "").trim();
  if (!prompt) {
    return Response.json({ error: "missing prompt" }, { status: 400 });
  }
  try {
    const remote = await fetch(XA1_AGENT_API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mode: "auto",
        prompt,
        client: "ios",
        token: "",
      }),
    });
    if (remote.ok) {
      const data = await remote.json();
      const reply = String(data.response ?? "").trim();
      if (reply) {
        return Response.json({ reply, open: data.open ?? null, local: false });
      }
    }
  } catch {
    // fall through
  }
  return Response.json({
    reply: body.locale === "fr" ? "Agent prêt. Donne une tâche." : "Agent ready. Give a task.",
    local: true,
  });
}
