"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { IPHONE_SHORTCUT_URL, IOS_APPS, STRIPE_CHECKOUT_URL } from "@/lib/constants";
import { botDisplayName, botJob } from "@/lib/bots";
import { emptySheet } from "@/lib/tables";
import { t } from "@/lib/i18n";
import { modelOfTheDay } from "@/lib/models";
import { useWorkspace } from "@/lib/store";
import type { BotId, WorkspaceTab } from "@/lib/types";
import { assertNever } from "@/lib/types";
import { Composer } from "./composer";
import { DeskRdp } from "./desk-rdp";
import { MessageList } from "./message-list";
import { SheetEditor } from "./sheet-editor";

function TabButton({
  id,
  current,
  label,
  onClick,
}: {
  id: WorkspaceTab;
  current: WorkspaceTab;
  label: string;
  onClick: (id: WorkspaceTab) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(id)}
      className={`text-[11px] font-medium ${current === id ? "text-white" : "text-white/35"}`}
    >
      {label}
    </button>
  );
}

export function WorkspaceApp() {
  const { state, locale, setLocale, send, setJobStatus, toggleAlwaysOn, upsertSheet } =
    useWorkspace();
  const [tab, setTab] = useState<WorkspaceTab>("chat");
  const [activeBot, setActiveBot] = useState<BotId | null>(null);
  const [phoneQuery, setPhoneQuery] = useState("");
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);
  const bot = state.bots.find((item) => item.id === activeBot) ?? null;
  const needsYou = state.jobs.filter((job) => job.status === "needs_you");

  const title = useMemo(() => {
    switch (tab) {
      case "chat":
        return copy("tabChat");
      case "team":
        return bot ? botDisplayName(bot, locale) : copy("teamTitle");
      case "files":
        return copy("filesTitle");
      case "iphone":
        return copy("iphoneTitle");
      case "desk":
        return copy("deskTitle");
      default: {
        const _exhaustive: never = tab;
        return assertNever(_exhaustive, "WorkspaceTab");
      }
    }
  }, [tab, bot, locale]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-black text-white safe-pad">
      <header className="flex items-center justify-between px-4 pb-2 pt-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.18em] text-white/35">
            XA1 · {modelOfTheDay().label}
          </div>
          <h1 className="text-[28px] font-semibold tracking-tight">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "fr" : "en")}
            className="rounded-full bg-[#1c1c1e] px-3 py-1.5 text-xs"
          >
            {locale.toUpperCase()}
          </button>
          <a
            href={STRIPE_CHECKOUT_URL}
            className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-[#30d158]"
          >
            {copy("pro")}
          </a>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto no-scrollbar">
        {tab === "chat" ? (
          <div className="mx-auto flex min-h-full max-w-lg flex-col">
            <MessageList messages={state.chat} empty={copy("emptyChat")} />
          </div>
        ) : null}

        {tab === "team" && !bot ? (
          <div className="mx-auto max-w-lg px-4 pb-8">
            <p className="mb-4 text-sm text-white/45">{copy("teamSub")}</p>
            <div className="space-y-2">
              {state.bots.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveBot(item.id)}
                  className="flex w-full items-center gap-3 rounded-3xl bg-[#1c1c1e] px-3 py-3 text-left"
                >
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold text-black"
                    style={{ background: item.accent }}
                  >
                    {botDisplayName(item, locale).slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-medium">{botDisplayName(item, locale)}</div>
                    <div className="truncate text-[13px] text-white/40">
                      {item.last || botJob(item, locale)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "team" && bot ? (
          <div className="mx-auto flex min-h-full max-w-lg flex-col">
            <button
              type="button"
              onClick={() => setActiveBot(null)}
              className="px-4 pb-2 text-left text-sm text-[#0a84ff]"
            >
              ← {copy("teamTitle")}
            </button>
            <MessageList messages={bot.log} empty={botJob(bot, locale)} />
          </div>
        ) : null}

        {tab === "files" ? (
          <div className="mx-auto max-w-lg space-y-4 px-4 pb-8">
            <p className="text-sm text-white/45">{copy("filesSub")}</p>
            <button
              type="button"
              onClick={() =>
                upsertSheet(emptySheet(locale === "fr" ? "Nouveau tableau" : "New sheet"))
              }
              className="h-11 w-full rounded-2xl bg-white text-sm font-semibold text-black"
            >
              {copy("newSheet")}
            </button>
            {state.sheets.length === 0 ? (
              <p className="text-sm text-white/40">{copy("emptyFiles")}</p>
            ) : (
              state.sheets.map((sheet) => <SheetEditor key={sheet.id} sheet={sheet} />)
            )}
          </div>
        ) : null}

        {tab === "iphone" ? (
          <div className="mx-auto max-w-lg px-4 pb-8">
            <p className="mb-4 text-sm text-white/45">{copy("iphoneSub")}</p>
            <div className="mb-4 flex gap-2">
              <input
                value={phoneQuery}
                onChange={(event) => setPhoneQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void send(phoneQuery, "iphone");
                    setPhoneQuery("");
                  }
                }}
                aria-label={copy("iphoneTitle")}
                className="h-12 flex-1 rounded-2xl border border-white/10 bg-[#1c1c1e] px-4 text-[16px]"
              />
              <button
                type="button"
                onClick={() => {
                  void send(phoneQuery, "iphone");
                  setPhoneQuery("");
                }}
                className="h-12 rounded-2xl bg-white px-4 text-sm font-semibold text-black"
              >
                {copy("iphoneGo")}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {IOS_APPS.map((app) => (
                <a
                  key={app.id}
                  href={app.url}
                  className="rounded-2xl bg-[#1c1c1e] px-2 py-3 text-center text-[12px]"
                >
                  {locale === "fr" ? app.label : app.labelEn}
                </a>
              ))}
            </div>
            <a
              href={IPHONE_SHORTCUT_URL}
              className="mt-4 flex h-12 items-center justify-center rounded-2xl border border-white/15 text-sm"
            >
              {copy("shortcut")}
            </a>
            <p className="mt-3 text-xs text-white/35">{copy("addHomeHint")}</p>
          </div>
        ) : null}

        {tab === "desk" ? (
          <div className="mx-auto max-w-lg space-y-4 px-4 pb-8">
            <p className="text-sm text-white/45">{copy("deskSub")}</p>
            <DeskRdp />
            <div className="flex items-center justify-between rounded-3xl bg-[#1c1c1e] px-4 py-3">
              <span>{copy("alwaysOn")}</span>
              <button
                type="button"
                onClick={toggleAlwaysOn}
                className={`h-7 w-12 rounded-full ${state.alwaysOn ? "bg-[#30d158]" : "bg-white/15"}`}
              >
                <span
                  className={`block h-7 w-7 rounded-full bg-white transition ${
                    state.alwaysOn ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            {needsYou.map((job) => (
              <div key={job.id} className="rounded-3xl border border-white/15 p-4">
                <div className="text-xs text-white/40">
                  {copy("needsYou")} · {job.bot}
                </div>
                <div className="mt-1 text-sm">{job.ask || job.task}</div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setJobStatus(job.id, "done")}
                    className="h-10 rounded-full bg-white px-4 text-sm font-semibold text-black"
                  >
                    {copy("approve")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setJobStatus(job.id, "rejected")}
                    className="h-10 rounded-full border border-white/15 px-4 text-sm"
                  >
                    {copy("reject")}
                  </button>
                </div>
              </div>
            ))}
            <div className="space-y-2">
              {state.jobs.slice(0, 8).map((job) => (
                <div key={job.id} className="rounded-2xl bg-[#1c1c1e] px-3 py-2 text-sm">
                  <span className="text-white/40">{job.bot}</span> · {job.task.slice(0, 80)} ·{" "}
                  <span className="text-white/35">{job.status}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="mb-2 text-xs uppercase tracking-wide text-white/35">{copy("files")}</div>
              {state.files.slice(0, 6).map((file) => (
                <pre
                  key={file.name}
                  className="mb-2 overflow-auto rounded-2xl bg-[#111] p-3 text-[11px] text-white/50"
                >
                  {file.name}
                  {"\n"}
                  {file.body.slice(0, 280)}
                </pre>
              ))}
            </div>
            <div>
              <div className="mb-2 text-xs uppercase tracking-wide text-white/35">{copy("memory")}</div>
              {state.memory.length === 0 ? (
                <p className="text-sm text-white/40">
                  {locale === "fr"
                    ? "Rien encore. Plus tu l’utilises, plus il te connaît."
                    : "Nothing yet. The more you use it, the more it knows you."}
                </p>
              ) : (
                state.memory.map((note) => (
                  <div key={note.id} className="text-sm text-white/70">
                    • {note.text}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
      </main>

      {(tab === "chat" || (tab === "team" && bot)) && (
        <div className="border-t border-white/10 bg-black/80 backdrop-blur-xl">
          <Composer
            locale={locale}
            onSend={(text) => {
              void send(text, tab === "team" && bot ? bot.id : undefined);
            }}
          />
        </div>
      )}

      <nav className="grid h-14 grid-cols-5 border-t border-white/10 bg-black/90">
        <TabButton id="chat" current={tab} label={copy("tabChat")} onClick={setTab} />
        <TabButton
          id="team"
          current={tab}
          label={copy("tabTeam")}
          onClick={(next) => {
            setActiveBot(null);
            setTab(next);
          }}
        />
        <TabButton id="files" current={tab} label={copy("tabFiles")} onClick={setTab} />
        <TabButton id="iphone" current={tab} label={copy("tabIphone")} onClick={setTab} />
        <TabButton id="desk" current={tab} label={copy("tabDesk")} onClick={setTab} />
      </nav>
      <div className="flex justify-center gap-4 pb-2 text-[11px] text-white/25">
        <Link href="/">xa1.ai</Link>
        <Link href="/faq">FAQ</Link>
      </div>
    </div>
  );
}
