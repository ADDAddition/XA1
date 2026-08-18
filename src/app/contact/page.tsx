"use client";

import { FormEvent, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { useLocale } from "@/components/site/locale-provider";
import { STORAGE_KEYS, SUPPORT_EMAIL } from "@/lib/constants";
import { t } from "@/lib/i18n";

export default function ContactPage() {
  const { locale } = useLocale();
  const [sent, setSent] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      subject: String(form.get("subject") ?? ""),
      message: String(form.get("message") ?? ""),
      at: Date.now(),
    };
    const existing = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.contact) || "[]") as unknown[];
    window.localStorage.setItem(STORAGE_KEYS.contact, JSON.stringify([payload, ...existing].slice(0, 20)));
    setSent(true);
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <main className="mx-auto grid max-w-5xl gap-8 px-5 py-16 md:grid-cols-2">
        <div>
          <h1 className="text-5xl font-semibold tracking-tight">{t(locale, "contactTitle")}</h1>
          <p className="mt-4 text-lg text-white/60">{t(locale, "contactSub")}</p>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-6 inline-block text-white underline">
            {SUPPORT_EMAIL}
          </a>
        </div>
        {sent ? (
          <div className="rounded-3xl border border-white/10 p-8 text-white/70">{t(locale, "sent")}</div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border border-white/10 p-6">
            <label className="block text-xs uppercase tracking-wide text-white/40">
              {t(locale, "name")}
              <input
                name="name"
                required
                className="mt-1 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-sm text-white"
              />
            </label>
            <label className="block text-xs uppercase tracking-wide text-white/40">
              {t(locale, "email")}
              <input
                name="email"
                type="email"
                required
                className="mt-1 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-sm text-white"
              />
            </label>
            <label className="block text-xs uppercase tracking-wide text-white/40">
              {t(locale, "subject")}
              <input
                name="subject"
                required
                className="mt-1 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-sm text-white"
              />
            </label>
            <label className="block text-xs uppercase tracking-wide text-white/40">
              {t(locale, "message")}
              <textarea
                name="message"
                required
                rows={4}
                className="mt-1 w-full resize-none rounded-2xl border border-white/10 bg-black px-4 py-3 text-sm text-white"
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-full bg-white py-3 text-sm font-semibold text-black"
            >
              {t(locale, "send")}
            </button>
          </form>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
