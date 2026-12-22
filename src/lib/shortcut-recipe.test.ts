import { describe, expect, it } from "vitest";
import { xa1ShortcutRecipe } from "./shortcut-recipe";

describe("xa1ShortcutRecipe", () => {
  it("names the shortcut Sandbox XA1 v2 in both languages", () => {
    expect(xa1ShortcutRecipe("fr")).toContain("Nom du raccourci : Sandbox XA1");
    expect(xa1ShortcutRecipe("en")).toContain("Shortcut name: Sandbox XA1");
    expect(xa1ShortcutRecipe("fr")).toContain("/api/shortcut");
    expect(xa1ShortcutRecipe("en")).toContain("appstore_search");
  });
});
