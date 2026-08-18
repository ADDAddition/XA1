export function imageUrl(prompt: string): string {
  const clean = prompt.trim().slice(0, 400) || "cinematic dark iPhone aurora";
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(clean)}?nologo=true&referrer=xa1.ai&model=flux`;
}

export function videoUrl(prompt: string): string {
  const clean = prompt.trim().slice(0, 400) || "cinematic dark iPhone aurora vortex";
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(`cinematic motion still, ${clean}`)}?nologo=true&referrer=xa1.ai&model=flux`;
}

export function isMediaRequest(text: string): "image" | "video" | null {
  if (/\b(vid[eé]o|film|clip|movie|animate)\b/i.test(text)) return "video";
  if (/\b(image|photo|picture|visuel|dessine|draw|g[eé]n[eè]re)\b/i.test(text)) return "image";
  return null;
}

export function extractMediaPrompt(text: string): string {
  return text
    .replace(
      /^(fais|fait|cr[eé]e|g[eé]n[eè]re|make|create|draw|generate)\s+(une?\s+)?(image|photo|vid[eé]o|picture|clip)?\s*(de|of|d['’])?\s*/i,
      "",
    )
    .trim();
}
