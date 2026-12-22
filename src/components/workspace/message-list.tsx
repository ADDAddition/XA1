"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatStarter } from "@/lib/starters";
import { useOptionalWorkspace } from "@/lib/store";
import type { GeneratedFile, Locale, Message } from "@/lib/types";
import { ActionCard } from "./action-card";
import { Markdown } from "./markdown";

function downloadGeneratedFile(file: GeneratedFile) {
  const blob = new Blob([file.content], { type: file.mime || "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function ThinkingBlock({
  message,
  locale,
  defaultOpen,
}: {
  message: Message;
  locale: Locale;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const fr = locale === "fr";
  const tools = message.toolLog ?? [];
  const actions = message.actions ?? [];
  const hasReasoning = Boolean(message.reasoning && message.reasoning.trim());

  if (message.pending) {
    return (
      <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#111114]/80 px-3 py-1.5 text-[12px] text-white/65">
        <span className="flex gap-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white/70" />
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white/50 [animation-delay:150ms]" />
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white/30 [animation-delay:300ms]" />
        </span>
        <span>{fr ? "Réflexion et exécution des outils…" : "Thinking and running tools…"}</span>
      </div>
    );
  }

  if (!hasReasoning && tools.length === 0 && actions.length === 0) return null;

  const totalMs = tools.reduce((acc, t) => acc + (t.ms || 0), 0);
  const summaryParts: string[] = [];
  if (tools.length > 0) {
    summaryParts.push(tools.length + " " + (fr ? (tools.length > 1 ? "outils" : "outil") : tools.length > 1 ? "tools" : "tool"));
  }
  if (actions.length > 0) {
    summaryParts.push(actions.length + " " + (fr ? (actions.length > 1 ? "actions iOS" : "action iOS") : actions.length > 1 ? "iOS actions" : "iOS action"));
  }
  if (totalMs > 0) summaryParts.push(totalMs + " ms");

  return (
    <div className="mb-2 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111114]/80 text-left transition-colors">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-[12px] text-white/70 hover:text-white"
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <span className="text-[11px] text-white/45" aria-hidden="true">{open ? "▾" : "▸"}</span>
          <span className="font-medium text-white/85">{fr ? "Réflexion & actions" : "Thinking & actions"}</span>
          {summaryParts.length > 0 ? (
            <span className="truncate text-white/45">· {summaryParts.join(" · ")}</span>
          ) : null}
        </span>
        {message.model ? (
          <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/60">
            {message.model}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="space-y-2 border-t border-white/[0.07] px-3 py-2.5 text-[12px]">
          {hasReasoning ? (
            <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl bg-black/50 px-2.5 py-2 leading-relaxed text-white/65">
              {message.reasoning}
            </div>
          ) : null}
          {tools.length > 0 ? (
            <ul className="space-y-1">
              {tools.map((entry, idx) => (
                <li
                  key={entry.tool + "-" + idx}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-2.5 py-1.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                    <span className="shrink-0 font-mono text-[11px] font-medium text-white/85">{entry.tool}</span>
                    {entry.input && entry.input !== "{}" ? (
                      <span className="min-w-0 flex-1 truncate text-[11px] text-white/45">{entry.input}</span>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-[10px]">
                    <span className={entry.status === "ok" ? "text-[#30d158]" : "text-[#ff453a]"}>
                      {entry.status === "ok" ? "OK" : "ERR"}
                    </span>
                    <span className="text-white/35">{entry.ms}ms</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          {actions.length > 0 ? (
            <div className="rounded-xl bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-white/65">
              ⚡ Sandbox XA1 : {actions.map((a) => a.action).join(" → ")}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function MessageList({
  messages,
  empty,
  starters,
  onStarter,
}: {
  messages: Message[];
  empty: string;
  starters?: ChatStarter[];
  onStarter?: (text: string) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const ws = useOptionalWorkspace();
  const locale = ws?.locale ?? "en";
  const showThinking = ws?.state.showThinking !== false;
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const fr = locale === "fr";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  function toggleSpeak(message: Message) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakingId === message.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(message.text.slice(0, 1800));
    utter.lang = fr ? "fr-CA" : "en-US";
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(message.id);
    window.speechSynthesis.speak(utter);
  }

  if (messages.length === 0) {
    const cards = (starters ?? []).slice(0, 4);
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-[20px] border border-white/[0.1] bg-[#0a0a0c]/90">
          <img src="/media/xa1-logo.png" alt="XA1" width={40} height={32} className="h-8 w-auto select-none" draggable={false} />
        </div>
        <h2 className="text-[22px] font-semibold tracking-tight text-white">{fr ? "Comment puis-je t’aider ?" : "How can I help?"}</h2>
        <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-white/50">{empty}</p>
        {cards.length > 0 && onStarter ? (
          <div className="mt-6 grid w-full max-w-md grid-cols-2 gap-2.5">
            {cards.map((starter) => (
              <button
                key={starter.text}
                type="button"
                onClick={() => onStarter(starter.text)}
                className="group flex min-h-[76px] flex-col items-start justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#111114]/85 px-3.5 py-3 text-left transition hover:border-white/[0.16] hover:bg-[#16161b]"
              >
                <span className="text-white/45" aria-hidden="true">
                  {starter.icon ?? "✦"}
                </span>
                <span className="text-[13.5px] font-medium leading-snug text-white/85">{starter.label}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  let lastBotIdx = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role !== "user") {
      lastBotIdx = i;
      break;
    }
  }

  return (
    <div className="space-y-5 px-4 py-5">
      {messages.map((message, idx) => {
        const mine = message.role === "user";
        const isLastBot = idx === lastBotIdx;
        return (
          <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
            <div className={`min-w-0 ${mine ? "max-w-[82%]" : "w-full"}`}>
              {!mine ? (
                <ThinkingBlock
                  message={message}
                  locale={locale}
                  defaultOpen={showThinking && isLastBot}
                />
              ) : null}
              <div
                className={`${
                  mine
                    ? "rounded-[20px] rounded-br-[6px] bg-[#2c2c31] px-3.5 py-2 text-[16px] leading-snug text-white whitespace-pre-wrap"
                    : "rounded-[20px] border border-white/[0.08] bg-[#111114]/95 px-4 py-3 text-white"
                }`}
              >
                {message.pending ? (
                  <span className="text-[14px] text-white/55">
                    {fr ? "Traitement en cours…" : "Working on it…"}
                  </span>
                ) : mine ? (
                  <span className="inline">
                    {message.voice ? (
                      <span
                        className="mr-1.5 inline-flex translate-y-[2px] text-white/55"
                        aria-label={fr ? "Message vocal" : "Voice message"}
                        title={fr ? "Message vocal" : "Voice message"}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                          <rect x="9" y="3" width="6" height="11.5" rx="3" />
                          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
                          <path d="M12 18v3" />
                        </svg>
                      </span>
                    ) : null}
                    {message.text}
                  </span>
                ) : (
                  <Markdown text={message.text} fr={fr} />
                )}
                {message.media ? (
                  message.media.kind === "video" ? (
                    <video
                      src={message.media.url}
                      controls
                      playsInline
                      className="mt-2 w-full rounded-2xl"
                    />
                  ) : (
                    <img src={message.media.url} alt="" className="mt-2 w-full rounded-2xl" />
                  )
                ) : null}
                {message.files && message.files.length > 0 ? (
                  <div className="mt-2.5 space-y-2">
                    {message.files.map((file, fIdx) => (
                      <div key={file.name + "-" + fIdx} className="rounded-2xl border border-white/10 bg-[#111113] p-3">
                        {file.isSvg ? (
                          <div
                            className="mb-2 flex justify-center rounded-xl bg-white p-2"
                            dangerouslySetInnerHTML={{ __html: file.content }}
                          />
                        ) : null}
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-[12px] text-white/85">📄 {file.name}</span>
                          <button
                            type="button"
                            onClick={() => downloadGeneratedFile(file)}
                            className="shrink-0 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-black"
                          >
                            {fr ? "Télécharger" : "Download"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
                {message.actions && message.actions.length > 0 ? (
                  <ActionCard
                    steps={message.actions}
                    locale={locale}
                    launched={message.launched}
                    queued={message.bgQueued}
                    onSaveMacro={
                      ws
                        ? (name, steps) => ws.addMacro({ name, icon: "⚡", steps })
                        : undefined
                    }
                  />
                ) : null}
                {message.sources && message.sources.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {message.sources.slice(0, 5).map((source, sIdx) => (
                      <a
                        key={`${source.url}-${sIdx}`}
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="max-w-full truncate rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/70 transition hover:text-white"
                      >
                        🌐 {source.title || source.url}
                      </a>
                    ))}
                  </div>
                ) : null}
                {message.openUrl ? (
                  <a
                    href={message.openUrl}
                    className="mt-2 block rounded-full bg-white/15 px-3 py-1.5 text-center text-[13px] font-semibold"
                  >
                    {message.openLabel ?? "Open"}
                  </a>
                ) : null}
                {message.queued && message.queued.length > 0 ? (
                  <div className="mt-1.5 text-[12px] text-white/45">
                    {message.queued.map((item) => item.label).join(" · ")}
                  </div>
                ) : null}
                {!mine && !message.pending ? (
                  <div className="mt-2.5 flex items-center gap-1 border-t border-white/[0.06] pt-2 text-[11px] text-white/35">
                    <span className="mr-auto truncate">{message.model || "XA1"}</span>
                    <CopyButton text={message.text} fr={fr} />
                    <button
                      type="button"
                      onClick={() => toggleSpeak(message)}
                      aria-label={fr ? "Écouter la réponse" : "Listen to reply"}
                      className="rounded-full px-2 py-0.5 text-[11px] text-white/45 transition hover:bg-white/[0.06] hover:text-white/85"
                    >
                      {speakingId === message.id ? (fr ? "Arrêter" : "Stop") : fr ? "Écouter" : "Listen"}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}

function CopyButton({ text, fr }: { text: string; fr: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard unavailable
        }
      }}
      aria-label={fr ? "Copier la réponse" : "Copy reply"}
      className="rounded-full px-2 py-0.5 text-[11px] text-white/45 transition hover:bg-white/[0.06] hover:text-white/85"
    >
      {copied ? (fr ? "Copié ✓" : "Copied ✓") : fr ? "Copier" : "Copy"}
    </button>
  );
}
