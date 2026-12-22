import { describe, expect, it } from "vitest";
import { agentOnIsLive, enqueueActions, nextQueuedAction, pendingJobs, queuedActions } from "./pending";
import type { Job, Message } from "./types";

function job(status: Job["status"]): Job {
  return {
    id: `j-${status}`,
    bot: "Comms",
    botId: "comms",
    task: "sms",
    status,
    at: 1,
  };
}

describe("pending", () => {
  it("surfaces only jobs that still need the user", () => {
    expect(pendingJobs([job("done"), job("needs_you"), job("queued"), job("working")]).map((item) => item.status)).toEqual([
      "needs_you",
      "queued",
    ]);
  });

  it("dedupes queued app opens from chat", () => {
    const messages: Message[] = [
      {
        id: "m1",
        role: "bot",
        text: "Maps then SMS",
        at: 1,
        queued: [
          { kind: "open_app", label: "Puis Messages", url: "sms:&body=ok" },
          { kind: "open_app", label: "Puis Messages", url: "sms:&body=ok" },
        ],
      },
    ];
    expect(queuedActions(messages)).toHaveLength(1);
  });

  it("keeps Agent on honest: live only while the page is visible", () => {
    expect(agentOnIsLive(true, true)).toBe(true);
    expect(agentOnIsLive(true, false)).toBe(false);
    expect(agentOnIsLive(false, true)).toBe(false);
  });

  it("lets the team take the next queued app, not the user", () => {
    const queue = enqueueActions([], [
      { kind: "open_app", label: "Puis Messages", url: "sms:&body=ok" },
    ]);
    expect(nextQueuedAction(queue)?.url).toBe("sms:&body=ok");
  });
});
