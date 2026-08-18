import { describe, expect, it } from "vitest";
import { applyTablePatch, isTableRequest, parseTableCommand, sheetFromMarkdown } from "./tables";

describe("tables", () => {
  it("detects table requests", () => {
    expect(isTableRequest("crée un tableau dépenses")).toBe(true);
    expect(isTableRequest("make a sales spreadsheet")).toBe(true);
    expect(isTableRequest("itinéraire Louvre")).toBe(false);
  });

  it("builds a sheet from markdown", () => {
    const sheet = sheetFromMarkdown("| A | B |\n| --- | --- |\n| 1 | 2 |", "Demo");
    expect(sheet?.cols).toEqual(["A", "B"]);
    expect(sheet?.rows[0]).toEqual(["1", "2"]);
  });

  it("parses a French expense table", () => {
    const parsed = parseTableCommand("crée un tableau de dépenses", "fr");
    expect(parsed?.sheet.cols).toEqual(["Date", "Poste", "Montant", "Note"]);
  });

  it("sets a cell like A1 = 40", () => {
    const created = parseTableCommand("make a table of weekly plan", "en");
    expect(created).not.toBeNull();
    const next = parseTableCommand("A1 = 40", "en", created ? [created.sheet] : []);
    expect(next?.patch).toEqual({ action: "set", row: 0, col: 0, value: "40" });
    if (created && next?.patch) {
      const patched = applyTablePatch(created.sheet, next.patch);
      expect(patched.rows[0][0]).toBe("40");
    }
  });
});
