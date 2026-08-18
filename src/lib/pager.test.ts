import { describe, expect, it } from "vitest";
import { scrollLeftForTab, tabFromScroll, tabIndex, WORKSPACE_TABS } from "./pager";

describe("pager", () => {
  it("keeps Chat, Team, Smartphone in swipe order", () => {
    expect(WORKSPACE_TABS).toEqual(["chat", "team", "phone"]);
    expect(tabIndex("chat")).toBe(0);
    expect(tabIndex("team")).toBe(1);
    expect(tabIndex("phone")).toBe(2);
  });

  it("maps scroll position to the nearest tab", () => {
    expect(tabFromScroll(0, 390)).toBe("chat");
    expect(tabFromScroll(200, 390)).toBe("chat");
    expect(tabFromScroll(390, 390)).toBe("team");
    expect(tabFromScroll(780, 390)).toBe("phone");
    expect(tabFromScroll(0, 0)).toBe("chat");
  });

  it("scrolls a tab click to the matching pane", () => {
    expect(scrollLeftForTab("phone", 390)).toBe(780);
  });
});
