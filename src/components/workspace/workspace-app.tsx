"use client";
import { ui } from "@/lib/ui-strings";
import { LanguagePicker } from "@/components/site/language-picker";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { botDisplayName, botJob } from "@/lib/bots";
import { t } from "@/lib/i18n";
import { WORKSPACE_TABS } from "@/lib/pager";
import { agentOnIsLive } from "@/lib/pending";
import { chatStarters } from "@/lib/starters";
import { useWorkspace } from "@/lib/store";
import type { BotId, Locale, Message, ModelMode, WorkspaceTab } from "@/lib/types";
import { assertNever } from "@/lib/types";
import { Composer } from "./composer";
import { MessageList } from "./message-list";
import { PendingBar } from "./pending-bar";
import { PhonePane } from "./phone-pane";
import { SkillsButton } from "./skills-panel";
import { StarfieldCanvas } from "./starfield-canvas";
import { SearchPanel } from "./search-panel";

const MODEL_MODES: { id: ModelMode; fr: string; en: string }[] = [
  { id: "auto", fr: "Auto", en: "Auto" },
  { id: "reasoning", fr: "Raisonnement", en: "Reasoning" },
  { id: "code", fr: "Code", en: "Code" },
  { id: "fast", fr: "Rapide", en: "Fast" },
  { id: "direct", fr: "Direct", en: "Direct" },
];

function modeLabel(m: { id: string; fr: string; en: string }, locale: Locale): string {
  if (locale === "fr") return m.fr;
  if (locale !== "en") {
    const map: Record<string, Partial<Record<string, string>>> = {
      reasoning: { es: "Razonamiento", pt: "Raciocínio", de: "Denken", it: "Ragionamento", ar: "التفكير", zh: "推理", ja: "推論", ko: "추론", ru: "Рассуждение", nl: "Redeneren", tr: "Akıl yürütme", hi: "तर्क" },
      fast: { es: "Rápido", pt: "Rápido", de: "Schnell", it: "Rapido", ar: "سريع", zh: "快速", ja: "高速", ko: "빠름", ru: "Быстро", nl: "Snel", tr: "Hızlı", hi: "तेज़" },
      code: { ar: "برمجة", zh: "代码", ja: "コード", ko: "코드", ru: "Код", hi: "कोड" },
    };
    const v = map[m.id]?.[locale];
    if (v) return v;
  }
  return m.en;
}

function botStarters(botId: BotId, fr: boolean) {
  const map: Record<BotId, { fr: string[]; en: string[] }> = {
    chef: { fr: ["Météo Montréal et prix du Bitcoin", "Crée un plan de journée"], en: ["Montreal weather and Bitcoin price", "Create a daily plan"] },
    iphone: { fr: ["Mets le mode nuit et baisse la luminosité à 20", "Rappelle-moi d’appeler à 18 h"], en: ["Enable night mode and set brightness to 20", "Remind me to call at 6 PM"] },
    comms: { fr: ["Rédige un courriel pro court", "Réponds au dernier SMS que je suis en route"], en: ["Draft a short professional email", "Reply to the last SMS that I'm on my way"] },
    research: { fr: ["Actualités IA aujourd’hui", "Compare 3 outils open-source"], en: ["AI news today", "Compare 3 open-source tools"] },
    writer: { fr: ["Écris un post court percutant", "Résume mes idées en 5 points"], en: ["Write a crisp short post", "Summarize my ideas in 5 points"] },
    planner: { fr: ["Crée un fichier .ics pour demain 10 h", "Organise ma semaine"], en: ["Create an .ics file for tomorrow 10 AM", "Organize my week"] },
    money: { fr: ["Convertis 250 USD en CAD", "Prix BTC et ETH en CAD"], en: ["Convert 250 USD to CAD", "BTC and ETH price in CAD"] },
    sales: { fr: ["Rédige un message de suivi client", "Pitch produit en 3 phrases"], en: ["Write a client follow-up message", "3-sentence product pitch"] },
  };
  const list = (map[botId] || map.chef)[fr ? "fr" : "en"];
  return list.map((text) => ({ label: text, text }));
}

export function WorkspaceApp() {
  const {
    state,
    locale,
    setLocale,
    setLocaleAuto,
    localeMode,
    send,
    toggleAlwaysOn,
    setModelMode,
    toggleThinking,
    addFile,
  } = useWorkspace();
  const thinkingOn = state.showThinking !== false;
  const modelMode: ModelMode = state.modelMode || "auto";
  const [tab, setTab] = useState<WorkspaceTab>("chat");
  const [activeBot, setActiveBot] = useState<BotId | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [visible, setVisible] = useState(true);
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);
  const bot = state.bots.find((item) => item.id === activeBot) ?? null;
  const fr = locale === "fr";
  const fileRef = useRef<HTMLInputElement>(null);
  const live = agentOnIsLive(state.alwaysOn, visible);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tParam = params.get("tab");
    if (tParam === "team" || tParam === "phone" || tParam === "chat") {
      setTab(tParam);
    }
  }, []);

  const title = useMemo(() => {
    switch (tab) {
      case "chat":
        return copy("tabChat");
      case "team":
        return bot ? botDisplayName(bot, locale) : copy("teamTitle");
      case "phone":
        return copy("tabPhone");
      default: {
        const _exhaustive: never = tab;
        return assertNever(_exhaustive, "WorkspaceTab");
      }
    }
  }, [tab, bot, locale]);

  useEffect(() => {
    function syncVisible() {
      setVisible(document.visibilityState === "visible");
    }
    syncVisible();
    document.addEventListener("visibilitychange", syncVisible);
    return () => document.removeEventListener("visibilitychange", syncVisible);
  }, []);

  function go(next: WorkspaceTab) {
    if (next === "team" && tab !== "team") setActiveBot(null);
    setTab(next);
  }

  function onSend(text: string, media?: Message["media"], options?: { voice?: boolean }) {
    void send(text, tab === "team" && bot ? bot.id : undefined, media, options);
  }

  return (
    <div className="app-shell safe-pad">
      <header className="relative z-20 shrink-0 border-b border-white/[0.08] bg-black/75 backdrop-blur-md">
        <div className="mx-auto flex h-12 max-w-3xl items-center gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Link href="/" className="flex shrink-0 items-center" aria-label="xa1.ai">
              <img src="/media/xa1-logo.png" alt="XA1" width={28} height={23} className="h-[22px] w-auto select-none" draggable={false} />
            </Link>
            <span className="hidden truncate text-[13px] text-white/40 sm:inline">{title}</span>
            {live ? <span className="live-dot">Live</span> : null}
          </div>

          <div className="flex min-w-0 flex-1 justify-center">
            <ModeMenu mode={modelMode} modes={MODEL_MODES} locale={locale} onChange={setModelMode} />
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <SkillsButton locale={locale} compact />
            <button
              type="button"
              onClick={toggleThinking}
              aria-pressed={thinkingOn}
              aria-label={ui(locale, "thinkingActions")}
              title={ui(locale, "showThinking")}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                thinkingOn ? "bg-white/[0.08] text-white/90" : "text-white/40 hover:text-white/70"
              }`}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18h6" />
                <path d="M10 21h4" />
                <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3Z" />
              </svg>
            </button>
            <LanguagePicker locale={locale} mode={localeMode} onPick={setLocale} onAuto={setLocaleAuto} />
          </div>
        </div>
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        <StarfieldCanvas />

        <div className="relative z-10 h-full w-full overflow-y-auto no-scrollbar">
          {tab === "chat" ? (
            <div className="mx-auto flex min-h-full max-w-2xl flex-col">
              <PendingBar queue={state.queue} locale={locale} />
              <MessageList
                messages={state.chat}
                empty={copy("emptyChat")}
                starters={chatStarters(locale)}
                onStarter={(text) => void send(text)}
              />
            </div>
          ) : tab === "team" ? (
            !bot ? (
              <div className="mx-auto max-w-2xl px-4 pb-8 pt-4">
                <p className="mb-4 text-[15px] text-white/55">{copy("teamSub")}</p>
                <div className="space-y-2">
                  {state.bots.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveBot(item.id)}
                      className="flex w-full items-center gap-3 rounded-[20px] border border-white/[0.08] bg-[#111114]/90 px-3.5 py-3 text-left transition hover:border-white/[0.16] hover:bg-[#16161b]"
                    >
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[16px] font-semibold text-black"
                        style={{ background: item.accent }}
                      >
                        {botDisplayName(item, locale).slice(0, 1)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[16px] font-medium text-white">{botDisplayName(item, locale)}</span>
                          <span className="text-[11px] text-white/40">→</span>
                        </div>
                        <div className="truncate text-[13px] text-white/50">
                          {item.last || botJob(item, locale)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto flex min-h-full max-w-2xl flex-col pt-2">
                <button
                  type="button"
                  onClick={() => setActiveBot(null)}
                  className="px-4 pb-2 text-left text-[15px] text-[#0a84ff]"
                >
                  ← {copy("teamTitle")}
                </button>
                <MessageList
                  messages={bot.log}
                  empty={botJob(bot, locale)}
                  starters={botStarters(bot.id, fr)}
                  onStarter={(text) => void send(text, bot.id)}
                />
              </div>
            )
          ) : (
            <div className="pt-3">
              <PhonePane />
            </div>
          )}
        </div>

        {searchOpen ? <SearchPanel onClose={() => setSearchOpen(false)} /> : null}
        {filesOpen ? (
          <div className="absolute inset-0 z-20 overflow-y-auto bg-black/94 px-4 pt-4">
            <div className="mx-auto max-w-lg">
              <button type="button" onClick={() => setFilesOpen(false)} className="text-[#0a84ff]">
                ← {copy("tabChat")}
              </button>
              <h2 className="mt-3 text-2xl font-semibold">{copy("filesTitle")}</h2>
              {state.files.length === 0 ? (
                <p className="mt-4 text-sm text-white/40">{copy("emptyFiles")}</p>
              ) : (
                state.files.map((file) => (
                  <div
                    key={`${file.name}-${file.at}`}
                    className="mt-3 rounded-2xl bg-[#1c1c1e] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-medium text-white">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setFilesOpen(false);
                          void send(
                            fr
                              ? `Analyse le fichier « ${file.name} » et résume les points clés.`
                              : `Analyze the file “${file.name}” and summarize the key points.`,
                          );
                        }}
                        className="shrink-0 rounded-full bg-[#0a84ff] px-3 py-1 text-[12px] font-semibold text-white"
                      >
                        {ui(locale, "analyzeWithAi")}
                      </button>
                    </div>
                    <pre className="mt-2 overflow-auto text-[12px] text-white/55">
                      {file.body.slice(0, 400)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
      </div>

      {(tab === "chat" || (tab === "team" && bot)) && (
        <Composer
          locale={locale}
          alwaysOn={state.alwaysOn}
          onToggleLive={toggleAlwaysOn}
          onSend={onSend}
          onSearch={() => setSearchOpen(true)}
          onFile={() => fileRef.current?.click()}
        />
      )}
      <input
        ref={fileRef}
        type="file"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            addFile({ name: file.name, body: String(reader.result ?? "").slice(0, 8000) });
            setFilesOpen(true);
          };
          reader.readAsText(file);
          event.target.value = "";
        }}
      />

      <nav className="tabbar">
        {WORKSPACE_TABS.map((item) => (
          <TabItem
            key={item}
            active={tab === item}
            label={tabLabel(item, copy)}
            onClick={() => go(item)}
            icon={item}
          />
        ))}
      </nav>

    </div>
  );
}

function tabLabel(tab: WorkspaceTab, copy: (key: Parameters<typeof t>[1]) => string): string {
  switch (tab) {
    case "chat":
      return copy("tabChat");
    case "team":
      return copy("tabTeam");
    case "phone":
      return copy("tabPhone");
    default: {
      const _exhaustive: never = tab;
      return assertNever(_exhaustive, "WorkspaceTab");
    }
  }
}

function TabItem({
  active,
  label,
  onClick,
  icon,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  icon: WorkspaceTab;
}) {
  return (
    <button type="button" onClick={onClick} className={`tab-item ${active ? "on" : ""}`}>
      <TabIcon name={icon} />
      <span>{label}</span>
    </button>
  );
}

function TabIcon({ name }: { name: WorkspaceTab }) {
  switch (name) {
    case "chat":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M4 5.5A3.5 3.5 0 0 1 7.5 2h9A3.5 3.5 0 0 1 20 5.5v7A3.5 3.5 0 0 1 16.5 16H10l-4.4 3.3A.8.8 0 0 1 4 18.7V5.5Z" />
        </svg>
      );
    case "team":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="9" cy="8" r="3.2" />
          <circle cx="16.5" cy="9.5" r="2.5" />
          <path d="M3.5 18.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5v.5h-11v-.5Zm11.5.5v-.5c0-1.5-.5-2.8-1.4-3.8.8-.4 1.8-.7 2.9-.7 2.4 0 4.5 1.6 4.5 4.2v.8h-6Z" />
        </svg>
      );
    case "phone":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="6.5" y="2.5" width="11" height="19" rx="2.6" />
          <path d="M10.5 18.5h3" strokeLinecap="round" />
        </svg>
      );
    default: {
      const _exhaustive: never = name;
      return assertNever(_exhaustive, "WorkspaceTab");
    }
  }
}

function ModeMenu({
  mode,
  modes,
  locale,
  onChange,
}: {
  mode: ModelMode;
  modes: { id: ModelMode; fr: string; en: string }[];
  locale: Locale;
  onChange: (mode: ModelMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = modes.find((m) => m.id === mode) ?? modes[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ui(locale, "aiMode")}
        className="inline-flex h-8 items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 text-[13px] font-medium text-white/85 transition hover:bg-white/[0.08]"
      >
        {modeLabel(current, locale)}
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`text-white/45 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <div
          role="listbox"
          aria-label={ui(locale, "aiMode")}
          className="absolute left-1/2 top-[calc(100%+6px)] z-30 w-44 -translate-x-1/2 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141418]/98 p-1 shadow-[0_18px_50px_rgba(0,0,0,0.6)] backdrop-blur-xl"
        >
          {modes.map((m) => {
            const active = m.id === mode;
            return (
              <button
                key={m.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(m.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[14px] transition ${
                  active ? "bg-white/[0.08] text-white" : "text-white/70 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {modeLabel(m, locale)}
                {active ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
