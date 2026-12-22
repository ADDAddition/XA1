"use client";

import Link from "next/link";
import { STRIPE_CHECKOUT_URL } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { useLocale } from "./locale-provider";

const NAV = {
  fr: { app: "App", affiliate: "Affiliation" },
  en: { app: "App", affiliate: "Affiliate" },
} as const;

function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="XA1">
      <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-white text-[17px] font-black tracking-[-0.12em] text-black">
        X
      </span>
      <span className="text-xl font-semibold tracking-[-0.08em]">A1</span>
    </Link>
  );
}

function LanguageSwitch() {
  const { locale, setLocale } = useLocale();
  return (
    <div
      className="flex shrink-0 items-center rounded-full border border-white/10 bg-white/[0.04] p-0.5 text-xs font-medium"
      role="group"
      aria-label="Langue / Language"
    >
      {(["fr", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={`rounded-full px-2.5 py-1 uppercase transition ${
            locale === l ? "bg-white text-black" : "text-white/60 hover:text-white"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function SiteHeader() {
  const { locale } = useLocale();
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);
  const links = [
    ["/", copy("navHome")],
    ["/app", NAV[locale].app],
    ["/contact", copy("navContact")],
  ] as const;

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#050508]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
        <Logo />
        <nav className="hidden items-center gap-1 text-sm md:flex" aria-label="Navigation">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="rounded-full px-3 py-1.5 text-white/65 transition hover:bg-white/[0.06] hover:text-white">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <Link
            href="/app"
            className="hidden rounded-full bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-white/90 md:inline-flex"
          >
            {locale === "fr" ? "Ouvrir l’agent" : "Open Agent"}
          </Link>
        </div>
      </div>
      <nav
        className="mx-auto flex max-w-6xl items-center gap-1 px-4 pb-2 text-sm md:hidden"
        aria-label="Navigation mobile"
      >
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-full px-3 py-1.5 text-white/65 transition hover:text-white">
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  const { locale } = useLocale();
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);

  return (
    <footer className="border-t border-white/[0.08] bg-[#050508]">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-10 text-[13px] text-white/50 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-white">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-[13px] font-black tracking-[-0.12em] text-black">X</span>
            <span className="text-base font-semibold tracking-[-0.08em]">A1</span>
          </div>
          <div>{copy("footerCopy")}</div>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Footer">
          <Link href="/" className="hover:text-white">
            {copy("navHome")}
          </Link>
          <Link href="/app" className="hover:text-white">
            {NAV[locale].app}
          </Link>
          <Link href="/contact" className="hover:text-white">
            {copy("navContact")}
          </Link>
          <Link href="/faq" className="hover:text-white">
            {copy("navFaq")}
          </Link>
          <Link href="/legal" className="hover:text-white">
            {copy("navLegal")}
          </Link>
          <Link href="/affiliate" className="hover:text-white">
            {NAV[locale].affiliate}
          </Link>
          <a href={STRIPE_CHECKOUT_URL} className="hover:text-white">
            {copy("pricingCta")}
          </a>
        </nav>
        <p className="max-w-xs leading-relaxed md:text-right">{copy("disclaimer")}</p>
      </div>
    </footer>
  );
}
