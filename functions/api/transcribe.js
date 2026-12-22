// /api/transcribe — Free speech-to-text via Workers AI @cf/openai/whisper-large-v3-turbo.
// Accepts base64 JSON { audio, mime?, locale? } (voice messages from iOS Safari audio/mp4 or desktop audio/webm)
// or a raw binary body (audio/*). Returns { ok, text, model }. Nothing is stored.
const WHISPER_MODEL = "@cf/openai/whisper-large-v3-turbo";
const MAX_BYTES = 6_000_000;

function bytesToBase64(buf) {
  let bin = "";
  const step = 0x8000;
  for (let i = 0; i < buf.byteLength; i += step) {
    bin += String.fromCharCode.apply(null, buf.subarray(i, i + step));
  }
  return btoa(bin);
}

export async function onRequestPost(context) {
  if (!context.env?.AI) {
    return Response.json({ ok: false, error: "AI binding unavailable" }, { status: 503 });
  }
  try {
    let audioBase64 = "";
    let language;
    const ct = (context.request.headers.get("content-type") || "").toLowerCase();
    if (ct.includes("application/json")) {
      const body = await context.request.json().catch(() => ({}));
      audioBase64 = String(body.audio || "")
        .replace(/^data:[^,]*;base64,/i, "")
        .replace(/\s+/g, "");
      if (body.locale === "fr" || body.locale === "en") language = body.locale;
      if (audioBase64.length > Math.ceil((MAX_BYTES * 4) / 3)) {
        return Response.json({ ok: false, error: "audio too large" }, { status: 413 });
      }
    } else {
      const buf = new Uint8Array(await context.request.arrayBuffer());
      if (buf.byteLength > MAX_BYTES) return Response.json({ ok: false, error: "audio too large" }, { status: 413 });
      audioBase64 = bytesToBase64(buf);
      const lang = (context.request.headers.get("x-xa1-locale") || "").toLowerCase();
      if (lang === "fr" || lang === "en") language = lang;
    }
    if (!audioBase64 || audioBase64.length < 64) return Response.json({ ok: false, error: "missing audio" }, { status: 400 });
    const res = await context.env.AI.run(WHISPER_MODEL, {
      audio: audioBase64,
      task: "transcribe",
      ...(language ? { language } : {}),
    });
    const text = String(res?.text || "").replace(/\s+/g, " ").trim();
    return Response.json({ ok: true, text, model: "Whisper Large v3 Turbo" });
  } catch (err) {
    return Response.json({ ok: false, error: "transcribe failed", detail: String(err?.message || err).slice(0, 180) }, { status: 502 });
  }
}
