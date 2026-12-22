import { createId } from "./id";
import type { Locale, Sheet, TablePatch } from "./types";

const TABLE_TRIGGER =
  /\b(tableaux?|tables?|tableur|spreadsheet|sheets?|grille|csv|colonnes?|rows?|cells?|cellule)\b/i;

export function isTableRequest(text: string): boolean {
  if (/\b(analyse|analyze|r[eé]sume|summarize|lis|read|explique|explain)\b.{0,30}\b(fichier|file)\b/i.test(text)) {
    return false;
  }
  return TABLE_TRIGGER.test(text) || /\|.+\|/.test(text);
}

export function emptySheet(name: string, cols = 4, rows = 6): Sheet {
  const headers = Array.from({ length: cols }, (_, index) =>
    index === 0 ? "A" : String.fromCharCode(65 + index),
  );
  return {
    id: createId("s"),
    name,
    cols: headers,
    rows: Array.from({ length: rows }, () => Array.from({ length: cols }, () => "")),
    updatedAt: Date.now(),
  };
}

export function sheetFromMarkdown(text: string, name: string): Sheet | null {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.includes("|"));
  if (lines.length < 2) return null;
  const parse = (line: string) =>
    line
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());
  const cols = parse(lines[0]).filter((cell) => !/^[-:]+$/.test(cell));
  if (cols.length === 0) return null;
  const rows = lines
    .slice(1)
    .map(parse)
    .filter((row) => !row.every((cell) => /^[-:]+$/.test(cell)))
    .map((row) => {
      const next = row.slice(0, cols.length);
      while (next.length < cols.length) next.push("");
      return next;
    });
  return {
    id: createId("s"),
    name,
    cols,
    rows: rows.length > 0 ? rows : [Array.from({ length: cols.length }, () => "")],
    updatedAt: Date.now(),
  };
}

export function applyTablePatch(sheet: Sheet, patch: TablePatch): Sheet {
  switch (patch.action) {
    case "rename":
      return { ...sheet, name: patch.name ?? sheet.name, updatedAt: Date.now() };
    case "set": {
      const rows = sheet.rows.map((row) => [...row]);
      const r = Math.max(0, patch.row ?? 0);
      const c = Math.max(0, patch.col ?? 0);
      while (rows.length <= r) {
        rows.push(Array.from({ length: sheet.cols.length }, () => ""));
      }
      while (rows[r].length <= c) {
        rows[r].push("");
      }
      rows[r][c] = patch.value ?? "";
      return { ...sheet, rows, updatedAt: Date.now() };
    }
    case "addRow": {
      const values = patch.values ?? [];
      const row = Array.from({ length: sheet.cols.length }, (_, index) => values[index] ?? "");
      return { ...sheet, rows: [...sheet.rows, row], updatedAt: Date.now() };
    }
    case "addCol": {
      const title = patch.name ?? String.fromCharCode(65 + sheet.cols.length);
      return {
        ...sheet,
        cols: [...sheet.cols, title],
        rows: sheet.rows.map((row) => [...row, ""]),
        updatedAt: Date.now(),
      };
    }
    case "create":
      return sheet;
    default: {
      const _exhaustive: never = patch.action;
      return _exhaustive;
    }
  }
}

export function parseTableCommand(
  text: string,
  locale: Locale,
  existing?: Sheet[],
): { sheet: Sheet; patch?: TablePatch } | null {
  if (!isTableRequest(text) && !existing?.length) return null;
  const named = text.match(
    /\b(?:tableau|table|sheet|grille)\s+(?:de\s+|of\s+|named\s+|appel[eé]\s+)?["“]?([^"”\n,]{2,40})/i,
  );
  const name =
    named?.[1]?.trim() || (locale === "fr" ? "Tableau XA1" : "XA1 Sheet");

  const markdown = sheetFromMarkdown(text, name);
  if (markdown) return { sheet: markdown };

  const setMatch = text.match(/\b([A-Za-z])(\d{1,3})\s*(?:=|à|a|:)\s*(.+)$/i);
  if (setMatch && existing?.[0]) {
    const col = setMatch[1].toUpperCase().charCodeAt(0) - 65;
    const row = Number(setMatch[2]) - 1;
    return {
      sheet: existing[0],
      patch: { action: "set", row, col, value: setMatch[3].trim() },
    };
  }

  if (/\b(ajoute|add)\s+(une\s+)?(ligne|row)\b/i.test(text) && existing?.[0]) {
    const values = text
      .split(/:|,|—|-/)
      .slice(1)
      .map((part) => part.trim())
      .filter(Boolean);
    return { sheet: existing[0], patch: { action: "addRow", values } };
  }

  if (!isTableRequest(text)) return null;

  const cols = inferCols(text, locale);
  const sheet = emptySheet(name, cols.length, 8);
  sheet.cols = cols;
  sheet.rows = Array.from({ length: 8 }, () => Array.from({ length: cols.length }, () => ""));
  return { sheet };
}

function inferCols(text: string, locale: Locale): string[] {
  const low = text.toLowerCase();
  if (/\b(d[eé]penses?|expenses?|budget|argent|money)\b/.test(low)) {
    return locale === "fr"
      ? ["Date", "Poste", "Montant", "Note"]
      : ["Date", "Item", "Amount", "Note"];
  }
  if (/\b(ventes?|sales|pipeline|crm)\b/.test(low)) {
    return locale === "fr"
      ? ["Compte", "Étape", "Montant", "Prochaine action"]
      : ["Account", "Stage", "Amount", "Next"];
  }
  if (/\b(plans?|agenda|semaine|weeks?|weekly|jours?)\b/.test(low)) {
    return locale === "fr"
      ? ["Jour", "Bloc", "Tâche", "Statut"]
      : ["Day", "Block", "Task", "Status"];
  }
  return locale === "fr" ? ["A", "B", "C", "D"] : ["A", "B", "C", "D"];
}

export function sheetToMarkdown(sheet: Sheet): string {
  const head = `| ${sheet.cols.join(" | ")} |`;
  const rule = `| ${sheet.cols.map(() => "---").join(" | ")} |`;
  const body = sheet.rows.map((row) => `| ${row.join(" | ")} |`).join("\n");
  return `${head}\n${rule}\n${body}`;
}

export function sheetToCsv(sheet: Sheet): string {
  const escape = (value: string) =>
    /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  return [sheet.cols, ...sheet.rows].map((row) => row.map(escape).join(",")).join("\n");
}
