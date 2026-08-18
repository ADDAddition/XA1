"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "./locale-provider";

export function AffiliateDock() {
  const { locale } = useLocale();
  const [open, setOpen] = useState(true);
  const fr = locale === "fr";

  return (
    <aside className={`aff-dock ${open ? "aff-dock-open" : "aff-dock-closed"}`}>
      <button type="button" className="aff-toggle" onClick={() => setOpen((value) => !value)}>
        40%
      </button>
      <div className="aff-panel">
        <div className="mb-2 text-[11px] font-bold tracking-wide text-[#e2d9f3]">
          {fr ? "Programme affilié" : "Affiliate program"}
        </div>
        <div className="text-[28px] font-semibold leading-none tracking-tight text-[#c084fc]">40%</div>
        <p className="mt-2 text-[10px] leading-relaxed text-white/50">
          {fr
            ? "1,80 $ / Pro / mois, à vie. Ton lien, tes stats."
            : "$1.80 / Pro / month, lifetime. Your link, your stats."}
        </p>
        <Link href="/affiliate" className="aff-cta">
          {fr ? "Gagner →" : "Start earning →"}
        </Link>
      </div>
    </aside>
  );
}
