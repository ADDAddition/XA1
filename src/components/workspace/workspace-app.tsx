"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { botDisplayName, botJob } from "@/lib/bots";
import { t } from "@/lib/i18n";
import { WORKSPACE_TABS } from "@/lib/pager";
import { agentOnIsLive } from "@/lib/pending";
import { chatStarters } from "@/lib/starters";
import { useWorkspace } from "@/lib/store";
import type { BotId, Message, ModelMode, WorkspaceTab } from "@/lib/types";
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
    send,
    toggleAlwaysOn,
    setModelMode,
    toggleThinking,
    addFile,
    ollama,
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

  function onSend(text: string, media?: Message["media"]) {
    void send(text, tab === "team" && bot ? bot.id : undefined, media);
  }

  return (
    <div className="app-shell safe-pad">
      <header className="shrink-0 border-b border-white/[0.06] bg-black/85 px-4 pb-2 pt-2 backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[12px] text-white/40">
              <span className="font-semibold tracking-tight text-white/70">XA1</span>
              {live ? <span className="live-dot">Live</span> : null}
              {ollama.armed ? <span className="text-[11px] text-white/30">{ollama.model}</span> : null}
            </div>
            <h1 className="truncate text-[30px] font-bold leading-tight tracking-tight sm:text-[34px]">{title}</h1>
          </div>
          <div className="mb-0.5 flex shrink-0 items-center gap-1.5">
            <SkillsButton locale={locale} />
            <button
              type="button"
              onClick={toggleThinking}
              aria-pressed={thinkingOn}
              title={fr ? "Afficher la réflexion et les outils" : "Show thinking and tools"}
              className={`inline-flex items-center gap-1 rounded-full bg-[#1c1c1e] px-2.5 py-1.5 text-xs transition ${thinkingOn ? "text-white/85" : "text-white/40"}`}
            >
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${thinkingOn ? "bg-white/80" : "bg-white/25"}`} />
              Thinking
            </button>
            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "fr" : "en")}
              className="rounded-full bg-[#1c1c1e] px-2.5 py-1.5 text-xs text-white/70"
            >
              {locale.toUpperCase()}
            </button>
          </div>
        </div>

        {/* Discreet matte model router bar */}
        <div className="mx-auto mt-2 flex max-w-2xl items-center gap-1 overflow-x-auto no-scrollbar" role="group" aria-label={fr ? "Mode IA" : "AI Mode"}>
          {MODEL_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModelMode(m.id)}
              aria-pressed={modelMode === m.id}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                modelMode === m.id
                  ? "bg-white text-black"
                  : "border border-white/10 bg-[#111113] text-white/60 hover:text-white"
              }`}
            >
              {fr ? m.fr : m.en}
            </button>
          ))}
        </div>
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        <StarfieldCanvas />

        <div className="relative z-10 h-full w-full overflow-y-auto no-scrollbar">
          {tab === "chat" ? (
            <div className="mx-auto flex min-h-full max-w-lg flex-col">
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
              <div className="mx-auto max-w-lg px-4 pb-8 pt-3">
                <p className="mb-4 text-[15px] text-white/55">{copy("teamSub")}</p>
                <div className="space-y-2">
                  {state.bots.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveBot(item.id)}
                      className="flex w-full items-center gap-3 rounded-[22px] border border-white/[0.06] bg-[#1c1c1e] px-3.5 py-3 text-left transition hover:border-white/15"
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
              <div className="mx-auto flex min-h-full max-w-lg flex-col pt-2">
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
                        {fr ? "Analyser avec l’IA" : "Analyze with AI"}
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
      <div className="home-indicator" aria-hidden="true" />
      <div className="flex justify-center gap-5 pb-1 text-[11px] text-white/22">
        <Link href="/">xa1.ai</Link>
        <Link href="/faq">FAQ</Link>
      </div>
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
