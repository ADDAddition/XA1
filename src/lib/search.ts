import type { Locale, WorkspaceState } from "./types";

export type SearchHit = {
  id: string;
  kind: "chat" | "memory" | "file" | "sheet" | "job";
  title: string;
  body: string;
};

export function searchWorkspace(state: WorkspaceState, query: string, locale: Locale): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const message of state.chat) {
    if (message.text.toLowerCase().includes(q)) {
      hits.push({
        id: message.id,
        kind: "chat",
        title: locale === "fr" ? "Chat" : "Chat",
        body: message.text.slice(0, 160),
      });
    }
  }
  for (const note of state.memory) {
    if (note.text.toLowerCase().includes(q)) {
      hits.push({
        id: note.id,
        kind: "memory",
        title: locale === "fr" ? "Mémoire" : "Memory",
        body: note.text,
      });
    }
  }
  for (const file of state.files) {
    if (`${file.name} ${file.body}`.toLowerCase().includes(q)) {
      hits.push({
        id: file.name,
        kind: "file",
        title: file.name,
        body: file.body.slice(0, 160),
      });
    }
  }
  for (const sheet of state.sheets) {
    const blob = `${sheet.name} ${sheet.cols.join(" ")} ${sheet.rows.flat().join(" ")}`.toLowerCase();
    if (blob.includes(q)) {
      hits.push({
        id: sheet.id,
        kind: "sheet",
        title: sheet.name,
        body: sheet.cols.join(" · "),
      });
    }
  }
  for (const job of state.jobs) {
    if (`${job.task} ${job.ask ?? ""}`.toLowerCase().includes(q)) {
      hits.push({
        id: job.id,
        kind: "job",
        title: job.bot,
        body: job.task.slice(0, 160),
      });
    }
  }
  return hits.slice(0, 20);
}
