"use client";

import { useEffect, useMemo, useRef, useState, type UIEvent } from "react";
import Link from "next/link";
import { botDisplayName, botJob } from "@/lib/bots";
import { t } from "@/lib/i18n";
import { scrollLeftForTab, tabFromScroll, WORKSPACE_TABS } from "@/lib/pager";
import { agentOnIsLive } from "@/lib/pending";
import { chatStarters } from "@/lib/starters";
import { useWorkspace } from "@/lib/store";
import type { BotId, Message, WorkspaceTab } from "@/lib/types";
import { assertNever } from "@/lib/types";
import { Composer } from "./composer";
import { MessageList } from "./message-list";
import { PendingBar } from "./pending-bar";
import { PhonePane } from "./phone-pane";
import { SkillsButton } from "./skills-panel";
import { StarfieldCanvas } from "./starfield-canvas";
import { SearchPanel } from "./search-panel";

export function WorkspaceApp() {
  const { state, locale, setLocale, send, toggleAlwaysOn, toggleFluidMode, addFile, ollama } = useWorkspace();
  const fluidOn = state.fluidMode !== false;
  const [tab, setTab] = useState<WorkspaceTab>("chat");
  const [activeBot, setActiveBot] = useState<BotId | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [visible, setVisible] = useState(true);
  const pagerRef = useRef<HTMLDivElement>(null);
  const fromBar = useRef(false);
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);
  const bot = state.bots.find((item) => item.id === activeBot) ?? null;
  const fr = locale === "fr";
  const fileRef = useRef<HTMLInputElement>(null);
  const live = agentOnIsLive(state.alwaysOn, visible);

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

  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;
    const align = () => {
      el.scrollTo({ left: scrollLeftForTab(tab, el.clientWidth), behavior: "auto" });
    };
    const observer = new ResizeObserver(align);
    observer.observe(el);
    return () => observer.disconnect();
  }, [tab]);

  function go(next: WorkspaceTab) {
    if (next === "team" && tab !== "team") setActiveBot(null);
    setTab(next);
    const el = pagerRef.current;
    if (!el) return;
    fromBar.current = true;
    el.scrollTo({ left: scrollLeftForTab(next, el.clientWidth), behavior: "smooth" });
    window.setTimeout(() => {
      fromBar.current = false;
    }, 420);
  }

  function onPagerScroll(event: UIEvent<HTMLDivElement>) {
    if (fromBar.current) return;
    const next = tabFromScroll(event.currentTarget.scrollLeft, event.currentTarget.clientWidth);
    if (next === tab) return;
    if (next === "team" && tab !== "team") setActiveBot(null);
    setTab(next);
  }

  function onSend(text: string, media?: Message["media"]) {
    void send(text, tab === "team" && bot ? bot.id : undefined, media);
  }

  return (
    <div className="app-shell safe-pad">
      <header className="flex items-end justify-between px-5 pb-2 pt-2">
        <div>
          <div className="flex items-center gap-2 text-[12px] text-white/40">
            <span className="font-semibold tracking-tight text-white/70">XA1</span>
            {live ? <span className="live-dot">{fr ? "Live" : "Live"}</span> : null}
            {state.alwaysOn && !visible ? (
              <span className="text-[11px] text-white/30">{copy("agentPaused")}</span>
            ) : null}
            {ollama.armed ? <span className="text-[11px] text-white/30">{ollama.model}</span> : null}
          </div>
          <h1 className="text-[34px] font-bold tracking-tight">{title}</h1>
        </div>
        <div className="mb-1 flex items-center gap-1.5">
          <SkillsButton locale={locale} />
        <button
          type="button"
          onClick={toggleFluidMode}
          aria-pressed={fluidOn}
          title={
            fr
              ? "Mode Fluide : lance les actions sur iPhone automatiquement"
              : "Fluid mode: runs actions on iPhone automatically"
          }
          className={
            "inline-flex items-center gap-1 rounded-full bg-[#1c1c1e] px-2.5 py-1.5 text-xs transition " +
            (fluidOn ? "text-white/80" : "text-white/40")
          }
        >
          <span
            aria-hidden="true"
            className={"h-1.5 w-1.5 rounded-full " + (fluidOn ? "bg-[#30d158]" : "bg-white/25")}
          />
          {fr ? "Fluide" : "Fluid"}
        </button>
        <button
          type="button"
          onClick={() => setLocale(locale === "en" ? "fr" : "en")}
          className="rounded-full bg-[#1c1c1e] px-3 py-1.5 text-xs text-white/70"
        >
          {locale.toUpperCase()}
        </button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        <StarfieldCanvas />
        <div
          ref={pagerRef}
          className="pager no-scrollbar relative z-10"
          onScroll={onPagerScroll}
        >
          <section className="pager-pane no-scrollbar">
            <div className="mx-auto flex min-h-full max-w-lg flex-col">
              <PendingBar queue={state.queue} locale={locale} />
              <MessageList
                messages={state.chat}
                empty={copy("emptyChat")}
                starters={chatStarters(locale)}
                onStarter={(text) => void send(text)}
              />
            </div>
          </section>

          <section className="pager-pane no-scrollbar">
            {!bot ? (
              <div className="mx-auto max-w-lg px-4 pb-8">
                <p className="mb-4 text-[15px] text-white/45">{copy("teamSub")}</p>
                <div className="space-y-2">
                  {state.bots.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveBot(item.id)}
                      className="flex w-full items-center gap-3 rounded-[22px] bg-[#1c1c1e] px-3 py-3 text-left"
                    >
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-full text-[17px] font-semibold text-black"
                        style={{ background: item.accent }}
                      >
                        {botDisplayName(item, locale).slice(0, 1)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[17px] font-medium">{botDisplayName(item, locale)}</div>
                        <div className="truncate text-[13px] text-white/40">
                          {item.last || botJob(item, locale)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto flex min-h-full max-w-lg flex-col">
                <button
                  type="button"
                  onClick={() => setActiveBot(null)}
                  className="px-4 pb-2 text-left text-[15px] text-[#0a84ff]"
                >
                  ← {copy("teamTitle")}
                </button>
                <MessageList messages={bot.log} empty={botJob(bot, locale)} />
              </div>
            )}
          </section>

          <section className="pager-pane no-scrollbar">
            <PhonePane />
          </section>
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
        <Link href="/">{fr ? "xa1.ai" : "xa1.ai"}</Link>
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
          <circle cx="9" cy="8" r="3" />
          <circle cx="16.5" cy="9" r="2.4" />
          <path d="M3.5 18.5c.4-3 3-4.5 5.5-4.5s5.1 1.5 5.5 4.5" />
          <path d="M14 18.5c.2-1.6 1.4-2.8 3.2-2.8 1.7 0 2.9 1.1 3.3 2.8" />
        </svg>
      );
    case "phone":
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="7" y="2" width="10" height="20" rx="2.4" />
          <rect x="10" y="18.2" width="4" height="1.2" rx="0.6" fill="black" />
        </svg>
      );
    default: {
      const _exhaustive: never = name;
      return assertNever(_exhaustive, "WorkspaceTab");
    }
  }
}
