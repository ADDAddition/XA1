import { describe, expect, it } from "vitest";
import { createDefaultBots } from "./bots";
import { searchWorkspace } from "./search";
import type { WorkspaceState } from "./types";

describe("searchWorkspace", () => {
  it("finds a chat line in local data", () => {
    const state: WorkspaceState = {
      bots: createDefaultBots(),
      jobs: [],
      files: [],
      memory: [{ id: "m1", text: "je préfère le train", at: 1 }],
      chat: [{ id: "c1", role: "user", text: "itinéraire Louvre", at: 1 }],
      desks: [],
      sheets: [],
      queue: [],
    macros: [],
      alwaysOn: true,
      locale: "fr",
    };
    expect(searchWorkspace(state, "louvre", "fr")[0]?.body).toContain("Louvre");
    expect(searchWorkspace(state, "train", "fr")[0]?.kind).toBe("memory");
  });
});
