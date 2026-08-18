"use client";

import { useMemo, useState } from "react";
import { searchWorkspace } from "@/lib/search";
import { useWorkspace } from "@/lib/store";

export function SearchPanel({ onClose }: { onClose: () => void }) {
  const { state, locale } = useWorkspace();
  const [query, setQuery] = useState("");
  const hits = useMemo(() => searchWorkspace(state, query, locale), [state, query, locale]);
  const fr = locale === "fr";

  return (
    <div className="absolute inset-0 z-30 bg-black/94 px-4 pt-3">
      <div className="mx-auto max-w-lg">
        <div className="flex gap-2">
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={fr ? "Chercher" : "Search"}
            placeholder={fr ? "Dans tes données" : "In your data"}
            className="h-11 flex-1 rounded-2xl border border-white/10 bg-[#1c1c1e] px-4 text-[16px]"
          />
          <button type="button" onClick={onClose} className="text-sm text-[#0a84ff]">
            {fr ? "OK" : "Done"}
          </button>
        </div>
        <p className="mt-2 text-[12px] text-white/35">
          {fr ? "Chat, mémoire, fichiers, tableaux. Rien ne sort." : "Chat, memory, files, sheets. Nothing leaves."}
        </p>
        <div className="mt-4 space-y-2">
          {hits.map((hit) => (
            <div key={`${hit.kind}-${hit.id}`} className="rounded-2xl bg-[#1c1c1e] px-3 py-2">
              <div className="text-[11px] uppercase tracking-wide text-white/35">{hit.title}</div>
              <div className="text-[14px] text-white/80">{hit.body}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
