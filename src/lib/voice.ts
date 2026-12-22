// Voice message helpers: recorder format detection (iOS Safari mp4/aac, Chrome/Firefox webm/ogg)
// and transcription through /api/transcribe (Workers AI Whisper Large v3 Turbo).

export const RECORDER_MIME_CANDIDATES = [
  "audio/mp4",
  "audio/aac",
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/ogg",
] as const;

export function pickRecorderMime(isSupported: ((type: string) => boolean) | null | undefined): string {
  if (typeof isSupported !== "function") return "";
  for (const type of RECORDER_MIME_CANDIDATES) {
    try {
      if (isSupported(type)) return type;
    } catch {
      // some browsers throw on unknown types
    }
  }
  return "";
}

export function formatRecordTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return m + ":" + String(s % 60).padStart(2, "0");
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const raw = String(reader.result ?? "");
      resolve(raw.includes(",") ? raw.slice(raw.indexOf(",") + 1) : raw);
    };
    reader.readAsDataURL(blob);
  });
}

export type TranscribeResult = { ok: boolean; text: string; error?: string };

/** Sends the recorded audio as base64 JSON to /api/transcribe and returns the clean transcript. */
export async function transcribeBlob(blob: Blob, locale: "fr" | "en"): Promise<TranscribeResult> {
  if (!blob || blob.size < 200) return { ok: false, text: "", error: "empty" };
  try {
    const audio = await blobToBase64(blob);
    const res = await fetch("/api/transcribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ audio, mime: blob.type || "audio/webm", locale }),
    });
    const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
    const text = String(data.text ?? "").trim();
    if (!res.ok || !text) return { ok: false, text: "", error: data.error || "no speech" };
    return { ok: true, text };
  } catch {
    return { ok: false, text: "", error: "network" };
  }
}
