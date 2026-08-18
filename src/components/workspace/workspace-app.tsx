"use client";

import { useMemo, useRef, useState, type TouchEvent } from "react";
import Link from "next/link";
import { botDisplayName, botJob } from "@/lib/bots";
import { t } from "@/lib/i18n";
import { useWorkspace } from "@/lib/store";
import type { BotId, Message, WorkspaceTab } from "@/lib/types";
import { assertNever } from "@/lib/types";
import { Composer } from "./composer";
import { MessageList } from "./message-list";
import { PhonePane } from "./phone-pane";
import { SearchPanel } from "./search-panel";

const TABS: WorkspaceTab[] = ["chat", "team", "phone"];

function tabIndex(tab: WorkspaceTab): number {
  return TABS.indexOf(tab);
}

export function WorkspaceApp() {
  const { state, locale, setLocale, send, toggleAlwaysOn, addFile, ollama } = useWorkspace();
  const [tab, setTab] = useState<WorkspaceTab>("chat");
  const [activeBot, setActiveBot] = useState<BotId | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);
  const bot = state.bots.find((item) => item.id === activeBot) ?? null;
  const fr = locale === "fr";
  const fileRef = useRef<HTMLInputElement>(null);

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

  function go(next: WorkspaceTab) {
    if (next === "team" && tab !== "team") setActiveBot(null);
    setTab(next);
  }

  function onTouchStart(event: TouchEvent) {
    const point = event.changedTouches[0];
    if (!point) return;
    touch.current = { x: point.clientX, y: point.clientY };
  }

  function onTouchEnd(event: TouchEvent) {
    const start = touch.current;
    const point = event.changedTouches[0];
    touch.current = null;
    if (!start || !point) return;
    const dx = point.clientX - start.x;
    const dy = point.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy)) return;
    const index = tabIndex(tab);
    if (dx < 0 && index < TABS.length - 1) go(TABS[index + 1]);
    if (dx > 0 && index > 0) go(TABS[index - 1]);
  }

  function onSend(text: string, media?: Message["media"]) {
    void send(text, tab === "team" && bot ? bot.id : undefined, media);
  }

  return (
    <div className="app-shell safe-pad" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header className="flex items-end justify-between px-5 pb-2 pt-2">
        <div>
          <div className="flex items-center gap-2 text-[12px] text-white/40">
            <span className="font-semibold tracking-tight text-white/70">XA1</span>
            {state.alwaysOn ? <span className="live-dot">{fr ? "Live" : "Live"}</span> : null}
            {ollama.armed ? <span className="text-[11px] text-white/30">{ollama.model}</span> : null}
          </div>
          <h1 className="text-[34px] font-bold tracking-tight">{title}</h1>
        </div>
        <button
          type="button"
          onClick={() => setLocale(locale === "en" ? "fr" : "en")}
          className="mb-1 rounded-full bg-[#1c1c1e] px-3 py-1.5 text-xs text-white/70"
        >
          {locale.toUpperCase()}
        </button>
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div
          className="flex h-full w-[300%] transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${tabIndex(tab) * 33.333}%)` }}
        >
          <section className="h-full w-1/3 overflow-y-auto no-scrollbar">
            <div className="mx-auto flex min-h-full max-w-lg flex-col">
              <MessageList messages={state.chat} empty={copy("emptyChat")} />
            </div>
          </section>

          <section className="h-full w-1/3 overflow-y-auto no-scrollbar">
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

          <section className="h-full w-1/3 overflow-y-auto no-scrollbar">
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
                  <pre
                    key={`${file.name}-${file.at}`}
                    className="mt-3 overflow-auto rounded-2xl bg-[#1c1c1e] p-3 text-[12px] text-white/55"
                  >
                    {file.name}
                    {"\n"}
                    {file.body.slice(0, 400)}
                  </pre>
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
        <TabItem
          active={tab === "chat"}
          label={copy("tabChat")}
          onClick={() => go("chat")}
          icon="chat"
        />
        <TabItem
          active={tab === "team"}
          label={copy("tabTeam")}
          onClick={() => go("team")}
          icon="team"
        />
        <TabItem
          active={tab === "phone"}
          label={copy("tabPhone")}
          onClick={() => go("phone")}
          icon="phone"
        />
      </nav>
      <div className="flex justify-center gap-5 pb-1 text-[11px] text-white/22">
        <Link href="/">{fr ? "xa1.ai" : "xa1.ai"}</Link>
        <Link href="/faq">FAQ</Link>
      </div>
    </div>
  );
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
  icon: "chat" | "team" | "phone";
}) {
  return (
    <button type="button" onClick={onClick} className={`tab-item ${active ? "on" : ""}`}>
      <TabIcon name={icon} />
      <span>{label}</span>
    </button>
  );
}

function TabIcon({ name }: { name: "chat" | "team" | "phone" }) {
  if (name === "chat") {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4 5.5A3.5 3.5 0 0 1 7.5 2h9A3.5 3.5 0 0 1 20 5.5v7A3.5 3.5 0 0 1 16.5 16H10l-4.4 3.3A.8.8 0 0 1 4 18.7V5.5Z" />
      </svg>
    );
  }
  if (name === "team") {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="9" cy="8" r="3" />
        <circle cx="16.5" cy="9" r="2.4" />
        <path d="M3.5 18.5c.4-3 3-4.5 5.5-4.5s5.1 1.5 5.5 4.5" />
        <path d="M14 18.5c.2-1.6 1.4-2.8 3.2-2.8 1.7 0 2.9 1.1 3.3 2.8" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="7" y="2" width="10" height="20" rx="2.4" />
      <rect x="10" y="18.2" width="4" height="1.2" rx="0.6" fill="black" />
    </svg>
  );
}
