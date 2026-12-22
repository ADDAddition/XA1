"use client";

import { FormEvent, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { useLocale } from "@/components/site/locale-provider";
import { SUPPORT_EMAIL } from "@/lib/constants";
import { t } from "@/lib/i18n";

export default function ContactPage() {
  const { locale } = useLocale();
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fr = locale === "fr";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      subject: String(form.get("subject") ?? "").trim(),
      message: String(form.get("message") ?? "").trim(),
      locale,
    };

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "submit failed");
      }
      setSent(true);
    } catch {
      setError(
        fr
          ? "Impossible d’envoyer le message pour le moment. Réessaie ou écris à support@xa1.ai."
          : "Unable to send your message right now. Please try again or email support@xa1.ai.",
      );
    } finally {
      setSending(false);
    }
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
          <div className="rounded-3xl border border-white/10 p-8 text-white/80">{t(locale, "sent")}</div>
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
            {error ? <p className="text-sm text-[#ff453a]">{error}</p> : null}
            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-full bg-white py-3 text-sm font-semibold text-black disabled:opacity-50"
            >
              {sending ? (fr ? "Envoi…" : "Sending…") : t(locale, "send")}
            </button>
          </form>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
