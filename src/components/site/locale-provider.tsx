"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Locale } from "@/lib/types";
import { detectBrowserLocale, resolveInitialLocale, saveLocaleChoice } from "@/lib/locales";

type LocaleApi = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  mode: "auto" | "manual";
  setAuto: () => void;
};

const LocaleContext = createContext<LocaleApi | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [mode, setMode] = useState<"auto" | "manual">("auto");

  useEffect(() => {
    const initial = resolveInitialLocale();
    setLocaleState(initial.locale);
    setMode(initial.mode);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    setMode("manual");
    saveLocaleChoice(next);
  }, []);

  const setAuto = useCallback(() => {
    saveLocaleChoice("auto");
    setMode("auto");
    setLocaleState(detectBrowserLocale());
  }, []);

  const value = useMemo(() => ({ locale, setLocale, mode, setAuto }), [locale, setLocale, mode, setAuto]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleApi {
  const value = useContext(LocaleContext);
  if (!value) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return value;
}
