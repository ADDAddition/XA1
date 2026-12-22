"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/types";
import { LOCALE_NAMES, UI_LOCALES } from "@/lib/locales";

const AUTO_LABEL: Record<Locale, string> = {
  fr: "Auto (navigateur)",
  en: "Auto (browser)",
  es: "Auto (navegador)",
  pt: "Auto (navegador)",
  de: "Auto (Browser)",
  it: "Auto (browser)",
  ar: "تلقائي (المتصفح)",
  zh: "自动（浏览器）",
  ja: "自動（ブラウザ）",
  ko: "자동(브라우저)",
  ru: "Авто (браузер)",
  nl: "Auto (browser)",
  tr: "Otomatik (tarayıcı)",
  hi: "ऑटो (ब्राउज़र)",
};

/** Compact language picker: "FR ▾" button opening a list with Auto + 14 UI languages. */
export function LanguagePicker({
  locale,
  mode,
  onPick,
  onAuto,
}: {
  locale: Locale;
  mode: "auto" | "manual";
  onPick: (locale: Locale) => void;
  onAuto: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={mode === "auto" ? AUTO_LABEL[locale] : LOCALE_NAMES[locale]}
        title={mode === "auto" ? AUTO_LABEL[locale] : LOCALE_NAMES[locale]}
        className="flex h-8 items-center gap-0.5 rounded-full px-1.5 text-[12px] font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white"
      >
        <span>{locale.toUpperCase()}</span>
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <div
          role="listbox"
          className="absolute end-0 z-50 mt-2 max-h-[60vh] w-44 overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#141418]/95 p-1 shadow-2xl backdrop-blur-xl"
        >
          <button
            type="button"
            role="option"
            aria-selected={mode === "auto"}
            onClick={() => {
              onAuto();
              setOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition hover:bg-white/[0.06] ${
              mode === "auto" ? "text-white" : "text-white/70"
            }`}
          >
            <span>{AUTO_LABEL[locale]}</span>
            {mode === "auto" ? <span aria-hidden="true">✓</span> : null}
          </button>
          <div className="my-1 h-px bg-white/[0.08]" />
          {UI_LOCALES.map((l) => {
            const active = mode === "manual" && l === locale;
            return (
              <button
                key={l}
                type="button"
                role="option"
                aria-selected={active}
                lang={l}
                onClick={() => {
                  onPick(l);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition hover:bg-white/[0.06] ${
                  active ? "text-white" : "text-white/70"
                }`}
              >
                <span>{LOCALE_NAMES[l]}</span>
                <span className="text-[11px] uppercase text-white/35">{active ? "✓" : l}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
