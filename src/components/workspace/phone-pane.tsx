"use client";

import { useState } from "react";
import { DEFAULT_OLLAMA_MODEL, IPHONE_SHORTCUT_URL, IOS_APPS, OLLAMA_MODELS } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { normalizeOllamaUrl, pingOllama } from "@/lib/ollama";
import { xa1ShortcutRecipe } from "@/lib/shortcut-recipe";
import { emptySheet } from "@/lib/tables";
import { useWorkspace } from "@/lib/store";
import { DeskRdp } from "./desk-rdp";
import { SheetEditor } from "./sheet-editor";

export function PhonePane() {
  const { state, locale, ollama, setOllama, send, upsertSheet } = useWorkspace();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const fr = locale === "fr";
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);

  async function activate() {
    setBusy(true);
    const next = {
      ...ollama,
      url: normalizeOllamaUrl(ollama.url),
      model: ollama.model || DEFAULT_OLLAMA_MODEL,
    };
    const ok = await pingOllama(next.url);
    setOllama({ ...next, armed: ok });
    setStatus(
      ok
        ? fr
          ? "Ollama armé. XA1 lui parle ; sinon Core prend le relais."
          : "Ollama armed. XA1 talks to it; Core takes over if it’s down."
        : fr
          ? "Injoignable. Sur Mac, même Wi‑Fi : OLLAMA_HOST=0.0.0.0 OLLAMA_ORIGINS=* ollama serve — URL http://192.168.x.x:11434"
          : "Unreachable. On your Mac, same Wi‑Fi: OLLAMA_HOST=0.0.0.0 OLLAMA_ORIGINS=* ollama serve — URL http://192.168.x.x:11434",
    );
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-lg space-y-5 px-4 pb-10">
      <p className="text-[15px] text-white/50">{copy("iphoneSub")}</p>
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void send(query, "iphone");
              setQuery("");
            }
          }}
          placeholder={fr ? "itinéraire Louvre, sms je suis en route" : "directions Louvre, text I’m on my way"}
          aria-label={copy("iphoneTitle")}
          className="h-12 flex-1 rounded-2xl border border-white/10 bg-[#1c1c1e] px-4 text-[16px]"
        />
        <button
          type="button"
          onClick={() => {
            void send(query, "iphone");
            setQuery("");
          }}
          className="h-12 rounded-2xl bg-white px-4 text-sm font-semibold text-black"
        >
          {copy("iphoneGo")}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-x-2 gap-y-4">
        {IOS_APPS.map((app) => (
          <a key={app.id} href={app.url} className="flex flex-col items-center gap-1.5">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[16px] text-[22px] shadow-inner"
              style={{ background: app.tint }}
            >
              {app.glyph}
            </span>
            <span className="max-w-[72px] truncate text-center text-[11px] text-white/80">
              {locale === "fr" ? app.label : app.labelEn}
            </span>
          </a>
        ))}
      </div>

      <a
        href={IPHONE_SHORTCUT_URL}
        className="flex h-12 items-center justify-center rounded-2xl border border-white/12 text-sm"
      >
        {copy("shortcut")}
      </a>
      <details className="rounded-3xl bg-[#1c1c1e] px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">{copy("shortcutRecipeTitle")}</summary>
        <pre className="mt-3 whitespace-pre-wrap text-[12px] leading-relaxed text-white/55">
          {xa1ShortcutRecipe(locale)}
        </pre>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(xa1ShortcutRecipe(locale));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          }}
          className="mt-3 h-10 w-full rounded-2xl bg-white text-sm font-semibold text-black"
        >
          {copied ? copy("copied") : copy("copyRecipe")}
        </button>
      </details>
      <p className="text-[12px] leading-relaxed text-white/35">{copy("phoneHonest")}</p>

      <details className="rounded-3xl bg-[#1c1c1e] px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">{copy("filesTitle")}</summary>
        <div className="mt-3 space-y-3">
          <button
            type="button"
            onClick={() => upsertSheet(emptySheet(fr ? "Nouveau tableau" : "New sheet"))}
            className="h-10 w-full rounded-2xl bg-white text-sm font-semibold text-black"
          >
            {copy("newSheet")}
          </button>
          {state.sheets.map((sheet) => (
            <SheetEditor key={sheet.id} sheet={sheet} />
          ))}
        </div>
      </details>

      <details className="rounded-3xl bg-[#1c1c1e] px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">{copy("deskTitle")}</summary>
        <div className="mt-3">
          <DeskRdp />
        </div>
      </details>

      <section className="rounded-3xl border border-white/10 bg-[#111] p-4">
        <div className="text-[11px] uppercase tracking-[0.16em] text-white/35">Ollama</div>
        <p className="mt-2 text-[13px] leading-relaxed text-white/50">{copy("ollamaHelp")}</p>
        <label className="mt-3 block text-[11px] text-white/40">
          URL
          <input
            value={ollama.url}
            onChange={(event) => setOllama({ ...ollama, url: event.target.value, armed: false })}
            className="mt-1 h-11 w-full rounded-2xl border border-white/10 bg-black px-3 text-[15px]"
            aria-label="Ollama URL"
          />
        </label>
        <label className="mt-3 block text-[11px] text-white/40">
          {fr ? "Modèle" : "Model"}
          <select
            value={ollama.model}
            onChange={(event) => setOllama({ ...ollama, model: event.target.value, armed: false })}
            className="mt-1 h-11 w-full rounded-2xl border border-white/10 bg-black px-3 text-[15px]"
          >
            {OLLAMA_MODELS.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={busy}
          onClick={() => void activate()}
          className="mt-3 h-11 w-full rounded-2xl bg-white text-sm font-semibold text-black disabled:opacity-50"
        >
          {ollama.armed ? (fr ? "Armé — réutiliser" : "Armed — reuse") : copy("activateOnce")}
        </button>
        {status ? <p className="mt-2 text-[12px] text-white/45">{status}</p> : null}
        {ollama.armed ? (
          <p className="mt-2 text-[12px] text-[#30d158]">
            {fr ? `Actif · ${ollama.model}` : `Live · ${ollama.model}`}
          </p>
        ) : null}
      </section>
    </div>
  );
}
