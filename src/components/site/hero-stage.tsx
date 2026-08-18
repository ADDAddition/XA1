"use client";

import Link from "next/link";
import { BOT_CATALOG, botDisplayName, botJob } from "@/lib/bots";
import { useLocale } from "./locale-provider";

export function HeroStage() {
  const { locale } = useLocale();

  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <div className="hero-orb" />
      <video
        className="hero-video"
        autoPlay
        muted
        loop
        playsInline
        poster="/media/hero-still-a.jpg"
      >
        <source src="/media/hero.mp4" type="video/mp4" />
      </video>
      <div className="phone-frame phone-float relative z-10 mx-auto">
        <div className="phone-screen flex flex-col bg-black text-white">
          <div className="flex items-center justify-between px-5 pb-1 pt-5">
            <div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-white/35">XA1</div>
              <div className="text-xl font-semibold tracking-tight">
                {locale === "fr" ? "Équipe" : "Team"}
              </div>
            </div>
            <span className="live-dot">{locale === "fr" ? "en ligne" : "live"}</span>
          </div>
          <div className="mt-1 flex-1 space-y-2 overflow-hidden px-4">
            {BOT_CATALOG.slice(0, 5).map((bot, index) => (
              <div
                key={bot.id}
                className="rise-card rounded-2xl bg-[#1c1c1e] px-3 py-2.5"
                style={{ animationDelay: `${index * 90}ms` }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold text-black"
                    style={{ background: bot.accent }}
                  >
                    {botDisplayName(bot, locale).slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{botDisplayName(bot, locale)}</div>
                    <div className="truncate text-[11px] text-white/45">{botJob(bot, locale)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Link
            href="/app"
            className="m-3 flex h-11 items-center justify-center rounded-2xl bg-white text-sm font-semibold text-black"
          >
            {locale === "fr" ? "Ouvrir XA1" : "Open XA1"}
          </Link>
        </div>
      </div>
    </div>
  );
}
