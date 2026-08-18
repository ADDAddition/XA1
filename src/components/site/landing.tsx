"use client";

import Link from "next/link";
import { IPHONE_SHORTCUT_URL, STRIPE_CHECKOUT_URL } from "@/lib/constants";
import { modelOfTheDay } from "@/lib/models";
import { t } from "@/lib/i18n";
import { AffiliateDock } from "./affiliate-dock";
import { AuroraCanvas } from "./aurora-canvas";
import { HeroStage } from "./hero-stage";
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
  const model = modelOfTheDay();

  return (
    <main className="relative">
      <AuroraCanvas />
      <AffiliateDock />
      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-[1.15fr_0.85fr] md:py-24">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#30d158]" />
            {copy("heroKicker")} · {model.label}
          </div>
          <h1 className="section-header text-5xl font-semibold tracking-tighter text-white md:text-7xl">
            {copy("heroTitle")}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-white/65 md:text-2xl">{copy("heroSub")}</p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/app"
              className="rounded-2xl bg-white px-8 py-3.5 text-sm font-semibold text-black transition hover:bg-white/90"
            >
              {copy("heroCta")}
            </Link>
            <a
              href="#what"
              className="rounded-2xl border border-white/20 px-8 py-3.5 text-sm text-white transition hover:bg-white/5"
            >
              {copy("heroSecondary")}
            </a>
          </div>
          <p className="text-sm text-white/40">{copy("heroPrice")}</p>
        </div>
        <HeroStage />
      </section>

      <section id="what" className="relative z-10 mx-auto grid max-w-6xl gap-4 px-5 pb-20 md:grid-cols-2">
        {FEATURES.map(([title, body]) => (
          <article
            key={title}
            className="rounded-[28px] border border-white/10 bg-black/45 p-6 backdrop-blur-xl transition hover:border-white/20"
          >
            <h2 className="text-2xl font-semibold tracking-tight">{copy(title)}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/55">{copy(body)}</p>
          </article>
        ))}
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-20">
        <div className="overflow-hidden rounded-[32px] border border-white/10 bg-black/50 p-8 backdrop-blur-xl md:p-12">
          <video
            className="mb-8 h-56 w-full rounded-3xl object-cover md:h-80"
            autoPlay
            muted
            loop
            playsInline
            poster="/media/hero-still-b.jpg"
          >
            <source src="/media/hero.mp4" type="video/mp4" />
          </video>
          <h2 className="section-header text-3xl font-semibold tracking-tighter md:text-5xl">
            {copy("vsTitle")}
          </h2>
          <p className="mt-4 max-w-2xl text-white/55">{copy("vsBody")}</p>
          <a
            href={IPHONE_SHORTCUT_URL}
            className="mt-6 inline-flex rounded-full border border-white/15 px-5 py-2.5 text-sm"
          >
            {copy("shortcut")}
          </a>
        </div>
      </section>

      <section id="pricing" className="relative z-10 mx-auto max-w-6xl px-5 pb-24">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-[32px] border border-white/10 bg-black/40 p-8 backdrop-blur-xl">
            <div className="text-5xl font-semibold tracking-tight">{copy("pricingTitle")}</div>
            <p className="mt-3 text-white/55">{copy("pricingBody")}</p>
            <a
              href={STRIPE_CHECKOUT_URL}
              className="mt-6 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black"
            >
              {copy("pricingCta")}
            </a>
          </div>
          <div className="rounded-[32px] border border-purple-400/20 bg-black/40 p-8 backdrop-blur-xl">
            <div className="text-5xl font-semibold tracking-tight text-[#c084fc]">40%</div>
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
