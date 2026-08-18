"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { runLocalAgent, createId } from "./agent";
import { botDisplayName, createDefaultBots } from "./bots";
import { STORAGE_KEYS } from "./constants";
import type { BotId, DeskSession, Job, JobStatus, Locale, Message, WorkspaceState } from "./types";
import { assertNever } from "./types";

const WorkspaceContext = createContext<WorkspaceApi | null>(null);

export type WorkspaceApi = {
  state: WorkspaceState;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  send: (text: string, botId?: BotId) => Promise<void>;
  addDesk: (desk: DeskSession) => void;
  setJobStatus: (id: string, status: JobStatus) => void;
  toggleAlwaysOn: () => void;
  reset: () => void;
};

function emptyState(locale: Locale): WorkspaceState {
  return {
    bots: createDefaultBots(),
    jobs: [],
    files: [],
    memory: [],
    chat: [],
    desks: [],
    alwaysOn: true,
    locale,
  };
}

function readLocale(): Locale {
  if (typeof window === "undefined") return "en";
  const stored = window.localStorage.getItem(STORAGE_KEYS.locale);
  return stored === "fr" ? "fr" : "en";
}

function loadState(locale: Locale): WorkspaceState {
  if (typeof window === "undefined") return emptyState(locale);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.state);
    if (!raw) return emptyState(locale);
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (!Array.isArray(parsed.bots) || parsed.bots.length === 0) {
      return emptyState(locale);
    }
    return { ...emptyState(locale), ...parsed, locale: parsed.locale || locale };
  } catch {
    return emptyState(locale);
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [state, setState] = useState<WorkspaceState>(() => emptyState("en"));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const nextLocale = readLocale();
    setLocaleState(nextLocale);
    setState(loadState(nextLocale));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(STORAGE_KEYS.state, JSON.stringify(state));
    window.localStorage.setItem(STORAGE_KEYS.locale, locale);
  }, [ready, state, locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    setState((current) => ({ ...current, locale: next }));
  }, []);

  const send = useCallback(async (text: string, botId?: BotId) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMessage: Message = {
      id: createId("m"),
      role: "user",
      text: trimmed,
      at: Date.now(),
    };

    setState((current) => ({
      ...current,
      chat: [...current.chat, userMessage],
    }));

    let remote: { reply?: string; open?: string } | null = null;
    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, botId, locale }),
      });
      if (response.ok) {
        remote = (await response.json()) as { reply?: string; open?: string };
      }
    } catch {
      remote = null;
    }

    setState((current) => {
      const local = runLocalAgent({
        text: trimmed,
        bots: current.bots,
        activeBotId: botId,
        locale: current.locale,
      });
      const replyText = remote?.reply?.trim() || local.reply;
      const openUrl = remote?.open || local.openUrl;
      const botMessage: Message = {
        id: createId("m"),
        role: "bot",
        text: replyText,
        at: Date.now(),
        openUrl,
        openLabel: local.openLabel,
      };
      const job: Job | null = local.job
        ? { ...local.job, id: createId("j"), at: Date.now() }
        : null;
      const file = job
        ? {
            name: `${local.botId}-${Date.now()}.txt`,
            body: `${trimmed}\n\n${replyText}`,
            at: Date.now(),
          }
        : null;

      const rdpFile = local.desk
        ? {
            name: `xa1-${local.desk.code}.rdp`,
            body: local.desk.rdp,
            at: Date.now(),
          }
        : null;

      return {
        ...current,
        chat: [...current.chat, botMessage],
        jobs: job ? [job, ...current.jobs].slice(0, 40) : current.jobs,
        desks: local.desk ? [local.desk, ...current.desks].slice(0, 20) : current.desks,
        files: [...(rdpFile ? [rdpFile] : []), ...(file ? [file] : []), ...current.files].slice(0, 30),
        memory: local.memory
          ? [{ id: createId("mem"), text: local.memory, at: Date.now() }, ...current.memory].slice(
              0,
              20,
            )
          : current.memory,
        bots: current.bots.map((bot) => {
          if (bot.id === local.botId || bot.id === (botId ?? local.botId)) {
            return {
              ...bot,
              log: [...bot.log, userMessage, botMessage],
              last: replyText.slice(0, 140),
              lastAt: Date.now(),
            };
          }
          if (local.delegatedTo && bot.id === local.delegatedTo) {
            return {
              ...bot,
              last: trimmed,
              lastAt: Date.now(),
              log: [
                ...bot.log,
                {
                  id: createId("m"),
                  role: "system",
                  text:
                    current.locale === "fr"
                      ? `Job reçu de ${botDisplayName(current.bots[0], "fr")}`
                      : `Job received from ${botDisplayName(current.bots[0], "en")}`,
                  at: Date.now(),
                },
              ],
            };
          }
          return bot;
        }),
      };
    });
  }, [locale]);

  const setJobStatus = useCallback((id: string, status: JobStatus) => {
    switch (status) {
      case "queued":
      case "working":
      case "needs_you":
      case "done":
      case "rejected":
        break;
      default: {
        const _exhaustive: never = status;
        assertNever(_exhaustive, "JobStatus");
      }
    }
    setState((current) => ({
      ...current,
      jobs: current.jobs.map((job) => (job.id === id ? { ...job, status } : job)),
    }));
  }, []);

  const addDesk = useCallback((desk: DeskSession) => {
    setState((current) => ({
      ...current,
      desks: [desk, ...current.desks.filter((item) => item.id !== desk.id)].slice(0, 20),
      files: [
        { name: `xa1-${desk.code}.rdp`, body: desk.rdp, at: Date.now() },
        ...current.files,
      ].slice(0, 30),
    }));
  }, []);

  const toggleAlwaysOn = useCallback(() => {
    setState((current) => ({ ...current, alwaysOn: !current.alwaysOn }));
  }, []);

  const reset = useCallback(() => {
    setState(emptyState(locale));
  }, [locale]);

  const api = useMemo<WorkspaceApi>(
    () => ({
      state,
      locale,
      setLocale,
      send,
      addDesk,
      setJobStatus,
      toggleAlwaysOn,
      reset,
    }),
    [state, locale, setLocale, send, addDesk, setJobStatus, toggleAlwaysOn, reset],
  );

  return createElement(WorkspaceContext.Provider, { value: api }, children);
}

export function useWorkspace(): WorkspaceApi {
  const value = useContext(WorkspaceContext);
  if (!value) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return value;
}

export function useOptionalWorkspace(): WorkspaceApi | null {
  return useContext(WorkspaceContext);
}
