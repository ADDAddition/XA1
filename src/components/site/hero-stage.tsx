"use client";

import Link from "next/link";
import { t } from "@/lib/i18n";
import { chatStarters } from "@/lib/starters";
import { useLocale } from "./locale-provider";

export function HeroStage() {
  const { locale } = useLocale();
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);
  const starters = chatStarters(locale);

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
              <div className="text-xl font-semibold tracking-tight">{copy("tabChat")}</div>
            </div>
            <span className="live-dot">{locale === "fr" ? "en ligne" : "live"}</span>
          </div>
          <div className="mt-3 flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="text-[14px] text-white/50">{copy("emptyChat")}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {starters.map((starter) => (
                <span key={starter.text} className="chip">
                  {starter.label}
                </span>
              ))}
            </div>
          </div>
          <div className="tabbar">
            <div className="tab-item on">
              <span>{copy("tabChat")}</span>
            </div>
            <div className="tab-item">
              <span>{copy("tabTeam")}</span>
            </div>
            <div className="tab-item">
              <span>{copy("tabPhone")}</span>
            </div>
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
