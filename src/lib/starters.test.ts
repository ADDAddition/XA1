import { describe, expect, it } from "vitest";
import { chatStarters } from "./starters";

describe("chatStarters", () => {
  it("offers real iPhone actions, not marketing chips", () => {
    const fr = chatStarters("fr").map((item) => item.text);
    expect(fr).toContain("itinéraire Louvre");
    expect(fr).toContain("sms je suis en route");
    expect(fr).toContain("tableau dépenses");
  });
});
