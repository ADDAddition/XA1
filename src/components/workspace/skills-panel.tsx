"use client";

import { useEffect, useState } from "react";
import { XA1_SKILLS } from "@/lib/skills";
import type { Locale } from "@/lib/types";

export function SkillsButton({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const fr = locale === "fr";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-1 rounded-full bg-[#1c1c1e] px-2.5 py-1.5 text-xs text-white/80"
      >
        <span aria-hidden="true">✦</span>
        {fr ? "Outils" : "Tools"}
        <span className="text-white/40">{XA1_SKILLS.length}</span>
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={fr ? "Outils et skills" : "Tools & Skills"}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-white/10 bg-[#111113] p-5 sm:rounded-[28px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[20px] font-semibold tracking-tight">{fr ? "Outils & Skills" : "Tools & Skills"}</h2>
                <p className="mt-1 text-[13px] text-white/50">
                  {fr
                    ? XA1_SKILLS.length + " modules actifs en production sur xa1.ai."
                    : XA1_SKILLS.length + " modules active in production on xa1.ai."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={fr ? "Fermer" : "Close"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70"
              >
                ✕
              </button>
            </div>
            <ul className="mt-4 space-y-2">
              {XA1_SKILLS.map((skill) => (
                <li key={skill.id} className="flex items-start gap-3 rounded-2xl bg-white/[0.04] px-3 py-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-[15px]" aria-hidden="true">
                    {skill.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-medium text-white">{fr ? skill.name.fr : skill.name.en}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-white/50">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#30d158]" />
                        {fr ? "Actif" : "Active"}
                      </span>
                    </div>
                    <div className="text-[12px] leading-relaxed text-white/55">{fr ? skill.detail.fr : skill.detail.en}</div>
                    <div className="mt-0.5 truncate font-mono text-[11px] text-white/35">{skill.endpoint}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
