import type { AgentTool, Job, Message, QueuedAction } from "./types";

export function pendingJobs(jobs: Job[]): Job[] {
  return jobs.filter((job) => job.status === "needs_you" || job.status === "queued");
}

export function queuedActions(messages: Message[]): AgentTool[] {
  const seen = new Set<string>();
  const next: AgentTool[] = [];
  for (const message of messages) {
    for (const tool of message.queued ?? []) {
      if (!tool.url) continue;
      const key = `${tool.label}|${tool.url}`;
      if (seen.has(key)) continue;
      seen.add(key);
      next.push(tool);
    }
  }
  return next;
}

export function enqueueActions(current: QueuedAction[], incoming: AgentTool[]): QueuedAction[] {
  const extra = incoming
    .filter((item): item is AgentTool & { url: string } => Boolean(item.url))
    .map((item) => ({ url: item.url, label: item.label }));
  return [...extra, ...current].slice(0, 12);
}

export function nextQueuedAction(queue: QueuedAction[]): QueuedAction | null {
  return queue[0] ?? null;
}

export function agentOnIsLive(alwaysOn: boolean, visible: boolean): boolean {
  return alwaysOn && visible;
}
