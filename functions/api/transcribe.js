// /api/transcribe — Free speech-to-text via Workers AI @cf/openai/whisper-large-v3-turbo.
const WHISPER_MODEL = "@cf/openai/whisper-large-v3-turbo";

export async function onRequestPost(context) {
  if (!context.env?.AI) {
    return Response.json({ error: "AI binding unavailable" }, { status: 503 });
  }
  try {
    let audioBase64 = "";
    let language = undefined;
    const ct = (context.request.headers.get("content-type") || "").toLowerCase();
    if (ct.includes("application/json")) {
      const body = await context.request.json().catch(() => ({}));
      audioBase64 = String(body.audio || "").replace(/^data:audio\/[^;]+;base64,/, "");
      if (body.locale === "fr" || body.locale === "en") language = body.locale;
    } else {
      const buf = new Uint8Array(await context.request.arrayBuffer());
      if (buf.byteLength > 4_000_000) return Response.json({ error: "audio too large" }, { status: 413 });
      let bin = "";
      for (let i = 0; i < buf.byteLength; i++) bin += String.fromCharCode(buf[i]);
      audioBase64 = btoa(bin);
    }
    if (!audioBase64) return Response.json({ error: "missing audio" }, { status: 400 });
    const res = await context.env.AI.run(WHISPER_MODEL, {
      audio: audioBase64,
      ...(language ? { language } : {}),
    });
    const text = String(res?.text || "").trim();
    return Response.json({ ok: true, text, model: "Whisper Large v3 Turbo" });
  } catch (err) {
    return Response.json({ error: "transcribe failed", detail: String(err?.message || err).slice(0, 180) }, { status: 502 });
  }
}
