import type { Locale } from "./types";

export const UI_LOCALES: readonly Locale[] = ["fr", "en", "es", "pt", "de", "it", "ar", "zh", "ja", "ko", "ru", "nl", "tr", "hi"];

export const LOCALE_NAMES: Record<Locale, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
  pt: "Português",
  de: "Deutsch",
  it: "Italiano",
  ar: "العربية",
  zh: "中文",
  ja: "日本語",
  ko: "한국어",
  ru: "Русский",
  nl: "Nederlands",
  tr: "Türkçe",
  hi: "हिन्दी",
};

export const LOCALE_STORAGE_KEY = "xa1_lang";
export const LOCALE_MODE_KEY = "xa1.localeMode";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (UI_LOCALES as readonly string[]).includes(value);
}

/** Maps a BCP-47 tag (fr-CA, pt-BR, zh-Hans…) to a supported UI locale, or null. */
export function matchLocale(tag: string | undefined | null): Locale | null {
  if (!tag) return null;
  const base = tag.toLowerCase().split(/[-_]/)[0];
  return isLocale(base) ? base : null;
}

/** Browser language detection: first supported language in navigator.languages, else English. */
export function detectBrowserLocale(): Locale {
  if (typeof navigator === "undefined") return "en";
  const list = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language];
  for (const tag of list) {
    const m = matchLocale(tag);
    if (m) return m;
  }
  return "en";
}

/** Stored preference if the user picked a language manually, otherwise automatic browser detection. */
export function resolveInitialLocale(): { locale: Locale; mode: "auto" | "manual" } {
  if (typeof window === "undefined") return { locale: "en", mode: "auto" };
  try {
    const mode = window.localStorage.getItem(LOCALE_MODE_KEY);
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (mode === "manual" && isLocale(stored)) return { locale: stored, mode: "manual" };
    // Legacy: a stored fr/en without mode came from the old FR/EN toggle — keep it.
    if (!mode && (stored === "fr" || stored === "en")) return { locale: stored, mode: "manual" };
  } catch {
    // storage unavailable
  }
  return { locale: detectBrowserLocale(), mode: "auto" };
}

export function saveLocaleChoice(locale: Locale | "auto") {
  try {
    if (locale === "auto") {
      window.localStorage.setItem(LOCALE_MODE_KEY, "auto");
      window.localStorage.removeItem(LOCALE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(LOCALE_MODE_KEY, "manual");
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    }
  } catch {
    // ignore
  }
}

export function isRtl(locale: Locale): boolean {
  return locale === "ar";
}

/** BCP-47 tag for speech synthesis / recognition. */
export function speechTag(locale: Locale): string {
  const map: Record<Locale, string> = {
    fr: "fr-CA",
    en: "en-US",
    es: "es-ES",
    pt: "pt-BR",
    de: "de-DE",
    it: "it-IT",
    ar: "ar-SA",
    zh: "zh-CN",
    ja: "ja-JP",
    ko: "ko-KR",
    ru: "ru-RU",
    nl: "nl-NL",
    tr: "tr-TR",
    hi: "hi-IN",
  };
  return map[locale] || "en-US";
}

/** Guesses the language of a text from its script, falling back to the UI locale / browser. */
export function guessTextSpeechLang(text: string, fallback: Locale): string {
  const s = String(text || "");
  if (/[\u0600-\u06FF]/.test(s)) return "ar-SA";
  if (/[\u3040-\u30FF]/.test(s)) return "ja-JP";
  if (/[\uAC00-\uD7AF]/.test(s)) return "ko-KR";
  if (/[\u4E00-\u9FFF]/.test(s)) return "zh-CN";
  if (/[\u0400-\u04FF]/.test(s)) return fallback === "ru" ? "ru-RU" : "ru-RU";
  if (/[\u0900-\u097F]/.test(s)) return "hi-IN";
  if (fallback !== "fr" && fallback !== "en") return speechTag(fallback);
  if (typeof navigator !== "undefined" && navigator.language && fallback === "en") {
    // Latin script: trust UI locale when French, otherwise browser language if Latin-based
    const nav = matchLocale(navigator.language);
    if (nav && !["ar", "zh", "ja", "ko", "ru", "hi"].includes(nav)) return speechTag(nav);
  }
  return speechTag(fallback);
}
