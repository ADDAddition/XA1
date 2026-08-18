"use client";

import { useMemo, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { useLocale } from "@/components/site/locale-provider";
import { AFFILIATE_PER_USER, SITE_URL, STORAGE_KEYS } from "@/lib/constants";
import { t } from "@/lib/i18n";

function makeCode(): string {
  return `xa1-${Math.random().toString(36).slice(2, 8)}`;
}

export default function AffiliatePage() {
  const { locale } = useLocale();
  const [users, setUsers] = useState(10);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const earnings = useMemo(() => (users * AFFILIATE_PER_USER).toFixed(2), [users]);
  const link = `${SITE_URL}/?ref=${code || "yourcode"}`;

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl space-y-8 px-5 py-16">
        <h1 className="text-5xl font-semibold tracking-tight">{t(locale, "affiliateTitle")}</h1>
        <p className="text-lg text-white/60">{t(locale, "affiliateBody")}</p>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-3xl border border-white/10 p-5">
            <div className="text-3xl font-semibold text-purple-300">40%</div>
            <div className="mt-1 text-xs text-white/45">lifetime</div>
          </div>
          <div className="rounded-3xl border border-white/10 p-5">
            <div className="text-3xl font-semibold">$1.80</div>
            <div className="mt-1 text-xs text-white/45">/user/mo</div>
          </div>
          <div className="rounded-3xl border border-white/10 p-5">
            <div className="text-3xl font-semibold">30</div>
            <div className="mt-1 text-xs text-white/45">day cookie</div>
          </div>
        </div>
        <div className="rounded-3xl border border-white/10 p-6">
          <label className="text-sm text-white/50">{t(locale, "affiliateCalc")}</label>
          <input
            type="range"
            min={1}
            max={100}
            value={users}
            onChange={(event) => setUsers(Number(event.target.value))}
            className="mt-4 w-full"
          />
          <div className="mt-3 text-3xl font-semibold">
            ${earnings} / {users} Pro
          </div>
        </div>
        <div className="space-y-3 rounded-3xl border border-white/10 p-6">
          <button
            type="button"
            className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black"
            onClick={() => {
              const next =
                window.localStorage.getItem(STORAGE_KEYS.affiliate) || makeCode();
              window.localStorage.setItem(STORAGE_KEYS.affiliate, next);
              setCode(next);
            }}
          >
            {t(locale, "getLink")}
          </button>
          {code ? (
            <div className="flex flex-wrap items-center gap-3">
              <code className="rounded-2xl bg-white/5 px-3 py-2 text-sm">{link}</code>
              <button
                type="button"
                className="text-sm underline"
                onClick={async () => {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                }}
              >
                {copied ? t(locale, "copied") : "Copy"}
              </button>
            </div>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
