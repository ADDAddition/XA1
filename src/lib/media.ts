export function imageUrl(prompt: string): string {
  const clean = prompt.trim().slice(0, 350) || "cinematic dark iPhone aurora";
  return `/api/image?prompt=${encodeURIComponent(clean)}`;
}

export function videoUrl(prompt: string): string {
  const clean = prompt.trim().slice(0, 350) || "cinematic dark iPhone aurora vortex";
  return `/api/image?prompt=${encodeURIComponent(`cinematic motion still, ${clean}`)}`;
}

export function isMediaRequest(text: string): "image" | "video" | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  // Never treat photo uploads or analysis questions as image generation requests
  if (/^(photo\s+(jointe|attached)|analyse|analyze|d[eé]cris|describe|qu['’]y a-t-il|what['’]s in|what is in)/i.test(trimmed)) {
    return null;
  }
  if (/\b(g[eé]n[eè]re|cr[eé]e|fais|make|create|generate|animate)\b.{0,24}\b(vid[eé]o|film|clip|movie)\b/i.test(trimmed)) {
    return "video";
  }
  if (
    /\b(g[eé]n[eè]re|cr[eé]e|fais|dessine|imagine|draw|generate|create|make)\b.{0,24}\b(image|photo|picture|visuel|illustration|logo|dessin)\b/i.test(
      trimmed,
    ) ||
    /^(dessine|draw|g[eé]n[eè]re une? image|generate an? image)\b/i.test(trimmed)
  ) {
    return "image";
  }
  return null;
}

export function extractMediaPrompt(text: string): string {
  return text
    .replace(
      /^(fais|fait|cr[eé]e|g[eé]n[eè]re|dessine|make|create|draw|generate)\s+(moi\s+)?(une?\s+|an?\s+)?(image|photo|vid[eé]o|picture|clip|visuel|illustration|logo)?\s*(de|of|d['’])?\s*/i,
      "",
    )
    .trim();
}
