"use client";

import { sheetToCsv } from "@/lib/tables";
import { useWorkspace } from "@/lib/store";
import type { Sheet } from "@/lib/types";

export function SheetEditor({ sheet }: { sheet: Sheet }) {
  const { locale, patchSheet, upsertSheet } = useWorkspace();
  const fr = locale === "fr";

  function download() {
    const blob = new Blob([sheetToCsv(sheet)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${sheet.name.replace(/\s+/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="overflow-hidden rounded-[28px] border border-white/10 bg-[#111]">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <input
          value={sheet.name}
          aria-label={fr ? "Nom du tableau" : "Sheet name"}
          onChange={(event) => upsertSheet({ ...sheet, name: event.target.value, updatedAt: Date.now() })}
          className="w-full bg-transparent text-lg font-semibold outline-none"
        />
        <button
          type="button"
          onClick={download}
          className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-black"
        >
          CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-[13px]">
          <thead>
            <tr>
              <th className="w-8 bg-[#1c1c1e] px-2 py-2 text-white/30">#</th>
              {sheet.cols.map((col, colIndex) => (
                <th key={`${sheet.id}-h-${colIndex}`} className="bg-[#1c1c1e] px-1 py-2 font-medium">
                  <input
                    value={col}
                    aria-label={fr ? `Colonne ${colIndex + 1}` : `Column ${colIndex + 1}`}
                    onChange={(event) => {
                      const cols = sheet.cols.map((item, index) =>
                        index === colIndex ? event.target.value : item,
                      );
                      upsertSheet({ ...sheet, cols, updatedAt: Date.now() });
                    }}
                    className="w-full bg-transparent px-2 text-center outline-none"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheet.rows.map((row, rowIndex) => (
              <tr key={`${sheet.id}-r-${rowIndex}`}>
                <td className="bg-[#161616] px-2 text-center text-[11px] text-white/25">{rowIndex + 1}</td>
                {row.map((cell, colIndex) => (
                  <td key={`${sheet.id}-${rowIndex}-${colIndex}`} className="border-t border-white/5 p-0">
                    <input
                      value={cell}
                      aria-label={`${sheet.cols[colIndex] ?? "A"}${rowIndex + 1}`}
                      onChange={(event) =>
                        patchSheet(sheet.id, {
                          action: "set",
                          row: rowIndex,
                          col: colIndex,
                          value: event.target.value,
                        })
                      }
                      className="h-11 w-full bg-transparent px-2 outline-none focus:bg-white/5"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => patchSheet(sheet.id, { action: "addRow", values: [] })}
          className="h-10 flex-1 rounded-2xl border border-white/10 text-sm"
        >
          {fr ? "Ligne" : "Row"}
        </button>
        <button
          type="button"
          onClick={() => patchSheet(sheet.id, { action: "addCol" })}
          className="h-10 flex-1 rounded-2xl border border-white/10 text-sm"
        >
          {fr ? "Colonne" : "Column"}
        </button>
      </div>
    </div>
  );
}
