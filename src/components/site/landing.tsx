"use client";

import Link from "next/link";
import { IPHONE_SHORTCUT_URL, STRIPE_CHECKOUT_URL } from "@/lib/constants";
import { BOT_CATALOG, botDisplayName, botJob } from "@/lib/bots";
import { t } from "@/lib/i18n";
import { useLocale } from "./locale-provider";

const FEATURES = [
  ["feat1Title", "feat1Body"],
  ["feat2Title", "feat2Body"],
  ["feat3Title", "feat3Body"],
  ["feat4Title", "feat4Body"],
] as const;

export function LandingPage() {
  const { locale } = useLocale();
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);

  return (
    <main>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-[1.1fr_0.9fr] md:py-24">
        <div className="space-y-6">
          <div className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">
            {copy("heroKicker")}
          </div>
          <h1 className="text-5xl font-semibold tracking-tight text-white md:text-7xl">
            {copy("heroTitle")}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-white/60">{copy("heroSub")}</p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/app"
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-black"
            >
              {copy("heroCta")}
            </Link>
            <Link
              href="/app"
              className="rounded-full border border-white/15 px-6 py-3 text-sm text-white"
            >
              {copy("heroSecondary")}
            </Link>
          </div>
          <p className="text-sm text-white/40">{copy("heroPrice")}</p>
        </div>
        <div className="flex justify-center">
          <div className="phone-frame">
            <div className="phone-screen flex flex-col bg-black text-white">
              <div className="px-5 pb-2 pt-6">
                <div className="text-xs text-white/40">{copy("teamTitle")}</div>
                <div className="mt-1 text-2xl font-semibold">XA1</div>
              </div>
              <div className="mt-2 flex-1 space-y-2 overflow-auto px-4">
                {BOT_CATALOG.map((bot) => (
                  <div key={bot.id} className="rounded-2xl bg-[#1c1c1e] px-3 py-3">
                    <div className="text-sm font-medium">{botDisplayName(bot, locale)}</div>
                    <div className="text-xs text-white/50">{botJob(bot, locale)}</div>
                  </div>
                ))}
              </div>
              <Link
                href="/app"
                className="m-3 flex h-11 items-center justify-center rounded-2xl bg-white text-sm font-semibold text-black"
              >
                {copy("heroCta")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-20 md:grid-cols-2">
        {FEATURES.map(([title, body]) => (
          <article key={title} className="rounded-[28px] border border-white/10 bg-[#111] p-6">
            <h2 className="text-2xl font-semibold tracking-tight">{copy(title)}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/55">{copy(body)}</p>
          </article>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="rounded-[32px] border border-white/10 bg-gradient-to-b from-[#161618] to-[#0a0a0a] p-8 md:p-12">
          <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">{copy("vsTitle")}</h2>
          <p className="mt-4 max-w-2xl text-white/55">{copy("vsBody")}</p>
          <p className="mt-4 max-w-2xl text-sm text-white/45">
            {locale === "fr"
              ? "Bureaux RDP décentralisés : ton PC, un mesh pair-à-pair, ou un tunnel Cloudflare gratuit. L’agent s’en sert comme toi."
              : "Decentralized RDP desks: your PC, a peer mesh, or a free Cloudflare tunnel. The agent uses the same desk you do."}
          </p>
          <a
            href={IPHONE_SHORTCUT_URL}
            className="mt-6 inline-flex rounded-full border border-white/15 px-5 py-2.5 text-sm"
          >
            {copy("shortcut")}
          </a>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-5 pb-24">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-[32px] border border-white/10 p-8">
            <div className="text-5xl font-semibold tracking-tight">{copy("pricingTitle")}</div>
            <p className="mt-3 text-white/55">{copy("pricingBody")}</p>
            <a
              href={STRIPE_CHECKOUT_URL}
              className="mt-6 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black"
            >
              {copy("pricingCta")}
            </a>
          </div>
          <div className="rounded-[32px] border border-white/10 p-8">
            <div className="text-5xl font-semibold tracking-tight">40%</div>
            <h3 className="mt-3 text-2xl font-semibold">{copy("affiliateTitle")}</h3>
            <p className="mt-3 text-white/55">{copy("affiliateBody")}</p>
            <Link href="/affiliate" className="mt-6 inline-flex text-sm text-white underline">
              {copy("getLink")}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
