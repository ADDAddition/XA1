import type { IosActionStep } from "./types";

const DEVICE_KEY = "xa1_device_id";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Random UUID v4 from the Web Crypto API (never Math.random, never a shared value). */
function newRandomId(): string {
  if (typeof crypto === "undefined") return "";
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  if (typeof crypto.getRandomValues === "function") {
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }
  return "";
}

/** Stable per-browser device id used by the background queue (/api/queue). */
export function getDeviceId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id || !UUID_RE.test(id)) {
      id = newRandomId();
      if (!id) return "";
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

export async function enqueueBackground(steps: IosActionStep[], label: string): Promise<boolean> {
  const deviceId = getDeviceId();
  if (!deviceId || steps.length === 0) return false;
  try {
    const res = await fetch("/api/queue", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ deviceId, steps, label }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function peekBackground(): Promise<number | null> {
  const deviceId = getDeviceId();
  if (!deviceId) return null;
  try {
    const res = await fetch("/api/queue?peek=1&device=" + encodeURIComponent(deviceId), { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { count?: number };
    return typeof data.count === "number" ? data.count : 0;
  } catch {
    return null;
  }
}
