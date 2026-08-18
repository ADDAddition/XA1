import { describe, expect, it } from "vitest";
import { xa1ShortcutRecipe } from "./shortcut-recipe";

describe("xa1ShortcutRecipe", () => {
  it("names the shortcut XA1 in both languages", () => {
    expect(xa1ShortcutRecipe("fr")).toContain("Nom du raccourci : XA1");
    expect(xa1ShortcutRecipe("en")).toContain("Shortcut name: XA1");
  });
});
