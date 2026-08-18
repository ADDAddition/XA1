"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { runLocalAgent, createId } from "./agent";
import { botDisplayName, createDefaultBots } from "./bots";
import { STORAGE_KEYS } from "./constants";
import { extractMemory, mergeMemory } from "./memory";
import { askOllama, readOllama, shouldAskOllama, writeOllama } from "./ollama";
import { enqueueActions, nextQueuedAction } from "./pending";
import { applyTablePatch } from "./tables";
import type {
  AgentResult,
  BotId,
  DeskSession,
  Job,
  JobStatus,
  Locale,
  Message,
  OllamaConfig,
  Sheet,
  TablePatch,
  WorkspaceState,
} from "./types";
import { assertNever } from "./types";

const WorkspaceContext = createContext<WorkspaceApi | null>(null);

export type WorkspaceApi = {
  state: WorkspaceState;
  locale: Locale;
  ollama: OllamaConfig;
  setLocale: (locale: Locale) => void;
  send: (text: string, botId?: BotId, media?: Message["media"]) => Promise<void>;
  runQueued: () => void;
  addDesk: (desk: DeskSession) => void;
  upsertSheet: (sheet: Sheet) => void;
  patchSheet: (id: string, patch: TablePatch) => void;
  setJobStatus: (id: string, status: JobStatus) => void;
  toggleAlwaysOn: () => void;
  setOllama: (config: OllamaConfig) => void;
  addFile: (file: { name: string; body: string }) => void;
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
    sheets: [],
    queue: [],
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
    return {
      ...emptyState(locale),
      ...parsed,
      sheets: Array.isArray(parsed.sheets) ? parsed.sheets : [],
      queue: Array.isArray(parsed.queue) ? parsed.queue : [],
      locale: parsed.locale || locale,
    };
  } catch {
    return emptyState(locale);
  }
}

function applyLocal(
  current: WorkspaceState,
  userMessage: Message,
  local: AgentResult,
  botId?: BotId,
): WorkspaceState {
  const replyText = local.reply;
  const created = local.sheet;
  const nextSheet = created
    ? current.sheets.some((sheet) => sheet.id === created.id)
      ? current.sheets.map((sheet) => (sheet.id === created.id ? created : sheet))
      : [created, ...current.sheets]
    : current.sheets;
  const botMessage: Message = {
    id: createId("m"),
    role: "bot",
    text: replyText,
    at: Date.now(),
    openUrl: local.openUrl,
    openLabel: local.openLabel,
    model: local.model,
    tools: local.tools,
    media: local.media,
    sheetId: local.sheet?.id,
    queued: local.queued,
  };
  const job: Job | null = local.job ? { ...local.job, id: createId("j"), at: Date.now() } : null;
  const file = job
    ? {
        name: `${local.botId}-${Date.now()}.txt`,
        body: `${userMessage.text}\n\n${replyText}`,
        at: Date.now(),
      }
    : null;
  const rdpFile = local.desk
    ? { name: `xa1-${local.desk.code}.rdp`, body: local.desk.rdp, at: Date.now() }
    : null;
  const remembered = mergeMemory(current.memory, local.memory || extractMemory(userMessage.text));

  return {
    ...current,
    chat: [...current.chat, botMessage],
    jobs: job ? [job, ...current.jobs].slice(0, 40) : current.jobs,
    desks: local.desk ? [local.desk, ...current.desks].slice(0, 20) : current.desks,
    files: [
      ...(rdpFile ? [rdpFile] : []),
      ...(file ? [file] : []),
      ...(local.file ? [local.file] : []),
      ...current.files,
    ].slice(0, 30),
    sheets: nextSheet.slice(0, 20),
    queue: enqueueActions(current.queue, local.queued ?? []),
    memory: remembered,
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
          last: userMessage.text,
          lastAt: Date.now(),
          log: [
            ...bot.log,
            {
              id: createId("m"),
              role: "system",
              text:
                current.locale === "fr"
                  ? `${botDisplayName(current.bots[0], "fr")} a passé le job. J’agis.`
                  : `${botDisplayName(current.bots[0], "en")} handed this off. I’m acting.`,
              at: Date.now(),
            },
          ],
        };
      }
      return bot;
    }),
  };
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [state, setState] = useState<WorkspaceState>(() => emptyState("en"));
  const [ollama, setOllamaState] = useState<OllamaConfig>(readOllama);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const nextLocale = readLocale();
    setLocaleState(nextLocale);
    setState(loadState(nextLocale));
    setOllamaState(readOllama());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(STORAGE_KEYS.state, JSON.stringify(state));
    window.localStorage.setItem(STORAGE_KEYS.locale, locale);
  }, [ready, state, locale]);

  const firing = useRef(false);
  const runQueued = useCallback(() => {
    if (firing.current) return;
    const current = stateRef.current;
    if (!current.alwaysOn) return;
    const next = nextQueuedAction(current.queue);
    if (!next) return;
    firing.current = true;
    setState((live) => ({ ...live, queue: live.queue.slice(1) }));
    window.setTimeout(() => {
      window.location.href = next.url;
    }, 80);
  }, []);

  useEffect(() => {
    if (!ready) return;
    let timer = 0;
    function onReturn() {
      if (document.visibilityState !== "visible") return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        firing.current = false;
        runQueued();
      }, 220);
    }
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("pageshow", onReturn);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("pageshow", onReturn);
    };
  }, [ready, runQueued]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    setState((current) => ({ ...current, locale: next }));
  }, []);

  const setOllama = useCallback((config: OllamaConfig) => {
    setOllamaState(config);
    writeOllama(config);
  }, []);

  const send = useCallback(
    async (text: string, botId?: BotId, media?: Message["media"]) => {
      const trimmed = text.trim();
      if (!trimmed && !media) return;

      const userMessage: Message = {
        id: createId("m"),
        role: "user",
        text: trimmed || (media ? "photo" : ""),
        at: Date.now(),
        media,
      };

      let opened: string | undefined;
      let localAction = false;

      setState((current) => {
        const withUser = { ...current, chat: [...current.chat, userMessage] };
        const local = runLocalAgent({
          text: userMessage.text,
          bots: withUser.bots,
          activeBotId: botId,
          locale: withUser.locale,
          sheets: withUser.sheets,
        });
        opened = local.autoOpen ? local.openUrl : undefined;
        localAction = Boolean(local.autoOpen || local.sheet || local.desk || local.media);
        return applyLocal(withUser, userMessage, local, botId);
      });

      if (opened) {
        window.setTimeout(() => {
          window.location.href = opened as string;
        }, 120);
      }

      if (shouldAskOllama(localAction, ollama)) {
        const reply = await askOllama({
          config: ollama,
          prompt: userMessage.text,
          locale,
          memory: state.memory,
        });
        if (reply) {
          setState((current) => {
            const last = [...current.chat].reverse().find((message) => message.role === "bot");
            if (!last) return current;
            return {
              ...current,
              chat: current.chat.map((message) =>
                message.id === last.id ? { ...message, text: reply, model: ollama.model } : message,
              ),
            };
          });
        }
      }
    },
    [locale, ollama, state.memory],
  );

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

  const upsertSheet = useCallback((sheet: Sheet) => {
    setState((current) => ({
      ...current,
      sheets: [sheet, ...current.sheets.filter((item) => item.id !== sheet.id)].slice(0, 20),
    }));
  }, []);

  const patchSheet = useCallback((id: string, patch: TablePatch) => {
    setState((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) => (sheet.id === id ? applyTablePatch(sheet, patch) : sheet)),
    }));
  }, []);

  const addDesk = useCallback((desk: DeskSession) => {
    setState((current) => ({
      ...current,
      desks: [desk, ...current.desks.filter((item) => item.id !== desk.id)].slice(0, 20),
      files: [{ name: `xa1-${desk.code}.rdp`, body: desk.rdp, at: Date.now() }, ...current.files].slice(
        0,
        30,
      ),
    }));
  }, []);

  const addFile = useCallback((file: { name: string; body: string }) => {
    setState((current) => ({
      ...current,
      files: [{ name: file.name, body: file.body, at: Date.now() }, ...current.files].slice(0, 30),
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
      ollama,
      setLocale,
      send,
      runQueued,
      addDesk,
      upsertSheet,
      patchSheet,
      setJobStatus,
      toggleAlwaysOn,
      setOllama,
      addFile,
      reset,
    }),
    [
      state,
      locale,
      ollama,
      setLocale,
      send,
      runQueued,
      addDesk,
      upsertSheet,
      patchSheet,
      setJobStatus,
      toggleAlwaysOn,
      setOllama,
      addFile,
      reset,
    ],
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
