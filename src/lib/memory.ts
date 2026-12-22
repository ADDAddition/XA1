import { createId } from "./id";
import type { MemoryNote } from "./types";

const FACT =
  /\b(je m['’]appelle|je suis|j['’]habite|je vis|je préfère|souviens|remember|my name is|i live|i prefer|j['’]aime)\b/i;

export function extractMemory(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length < 8 || trimmed.length > 240) return null;
  if (!FACT.test(trimmed)) return null;
  return trimmed;
}

export function mergeMemory(existing: MemoryNote[], next?: string | null): MemoryNote[] {
  if (!next) return existing;
  const key = next.toLowerCase();
  const without = existing.filter((note) => note.text.toLowerCase() !== key);
  return [{ id: createId("mem"), text: next, at: Date.now() }, ...without].slice(0, 24);
}

export function memoryLines(notes: MemoryNote[]): string[] {
  return notes.map((note) => note.text);
}
