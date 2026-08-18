"use client";

import Link from "next/link";
import { STRIPE_CHECKOUT_URL } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { useLocale } from "./locale-provider";

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-white text-lg font-black tracking-[-0.12em] text-black">
        X
      </span>
      <span className="text-xl font-semibold tracking-[-0.08em]">A1</span>
    </Link>
  );
}

export function SiteHeader() {
  const { locale, setLocale } = useLocale();
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Logo />
        <nav className="hidden items-center gap-5 text-sm text-white/60 md:flex">
          <Link href="/affiliate" className="hover:text-white">
            {copy("navAffiliate")}
          </Link>
          <Link href="/faq" className="hover:text-white">
            {copy("navFaq")}
          </Link>
          <Link href="/legal" className="hover:text-white">
            {copy("navLegal")}
          </Link>
          <Link href="/contact" className="hover:text-white">
            {copy("navContact")}
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "fr" : "en")}
            className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/70"
          >
            {locale === "en" ? "FR" : "EN"}
          </button>
          <Link
            href="/app"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black"
          >
            {copy("navLaunch")}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { locale } = useLocale();
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);

  return (
    <footer className="border-t border-white/10 bg-black/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-xs text-white/40 md:flex-row md:items-center md:justify-between">
        <div>{copy("footerCopy")}</div>
        <div className="flex flex-wrap gap-4">
          <Link href="/" className="hover:text-white">
            {copy("navHome")}
          </Link>
          <Link href="/faq" className="hover:text-white">
            {copy("navFaq")}
          </Link>
          <Link href="/legal" className="hover:text-white">
            {copy("navLegal")}
          </Link>
          <Link href="/contact" className="hover:text-white">
            {copy("navContact")}
          </Link>
          <a href={STRIPE_CHECKOUT_URL} className="hover:text-white">
            {copy("pricingCta")}
          </a>
        </div>
        <p className="max-w-sm md:text-right">{copy("disclaimer")}</p>
      </div>
    </footer>
  );
}
