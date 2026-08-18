import type { AgentTool, Job, Message } from "./types";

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

export function agentOnIsLive(alwaysOn: boolean, visible: boolean): boolean {
  return alwaysOn && visible;
}
