import { describe, expect, it } from "vitest";
import { extractMemory, mergeMemory } from "./memory";

describe("memory", () => {
  it("keeps a first-person fact", () => {
    expect(extractMemory("je m’appelle Jeremy")).toContain("Jeremy");
  });

  it("ignores a short command", () => {
    expect(extractMemory("sms hi")).toBeNull();
  });

  it("dedupes the same fact", () => {
    const first = mergeMemory([], "je suis à Montréal");
    const next = mergeMemory(first, "je suis à Montréal");
    expect(next).toHaveLength(1);
  });
});
