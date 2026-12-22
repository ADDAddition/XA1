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
  botMessageId: string,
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
    id: botMessageId,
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
  const rdpFile = local.desk
    ? { name: `xa1-${local.desk.code}.rdp`, body: local.desk.rdp, at: Date.now() }
    : null;
  const remembered = mergeMemory(current.memory, local.memory || extractMemory(userMessage.text));

  return {
    ...current,
    chat: [...current.chat, botMessage],
    jobs: job ? [job, ...current.jobs].slice(0, 40) : current.jobs,
    desks: local.desk ? [local.desk, ...current.desks].slice(0, 20) : current.desks,
    sheets: nextSheet.slice(0, 20),
    files: [
      ...(rdpFile ? [rdpFile] : []),
      ...(local.file ? [local.file] : []),
      ...current.files,
    ].slice(0, 30),
    memory: remembered,
    queue: enqueueActions(current.queue, local.queued ?? []),
    bots: current.bots.map((bot) => {
      if (bot.id === local.botId || bot.id === (botId ?? local.botId)) {
        return {
          ...bot,
          last: replyText,
          lastAt: Date.now(),
          log: [...bot.log, userMessage, botMessage].slice(-30),
        };
      }
      if (local.delegatedTo && bot.id === local.delegatedTo) {
        return {
          ...bot,
          last: replyText,
          lastAt: Date.now(),
          log: [
            ...bot.log,
            {
              id: createId("m"),
              role: "user" as const,
              text:
                current.locale === "fr"
                  ? `[Délégué par Chef] ${userMessage.text}`
                  : `[Delegated by Chief] ${userMessage.text}`,
              at: Date.now(),
            },
            botMessage,
          ].slice(-30),
        };
      }
      return bot;
    }),
  };
}

function updateBotReply(
  current: WorkspaceState,
  botMessageId: string,
  patch: {
    text: string;
    model?: string;
    openUrl?: string | null;
    openLabel?: string;
    media?: Message["media"] | null;
  },
): WorkspaceState {
  const apply = (message: Message): Message =>
    message.id === botMessageId
      ? {
          ...message,
          text: patch.text,
          model: patch.model ?? message.model,
          openUrl: patch.openUrl ?? message.openUrl,
          openLabel: patch.openLabel ?? message.openLabel,
          media: patch.media ?? message.media,
        }
      : message;

  return {
    ...current,
    chat: current.chat.map(apply),
    bots: current.bots.map((bot) => {
      const has = bot.log.some((m) => m.id === botMessageId);
      if (!has) return bot;
      return {
        ...bot,
        last: patch.text,
        lastAt: Date.now(),
        log: bot.log.map(apply),
      };
    }),
    jobs: current.jobs.map((job, idx) =>
      idx === 0 && job.status === "working" ? { ...job, status: "done" } : job,
    ),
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
    const initialLocale = readLocale();
    setLocaleState(initialLocale);
    setState(loadState(initialLocale));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      // Avoid blowing up localStorage quota with huge base64 images
      const serializable: WorkspaceState = {
        ...state,
        chat: state.chat.slice(-60).map((m) =>
          m.media?.url?.startsWith("data:") ? { ...m, media: undefined } : m,
        ),
        bots: state.bots.map((b) => ({
          ...b,
          log: b.log.slice(-30).map((m) =>
            m.media?.url?.startsWith("data:") ? { ...m, media: undefined } : m,
          ),
        })),
      };
      window.localStorage.setItem(STORAGE_KEYS.state, JSON.stringify(serializable));
      window.localStorage.setItem(STORAGE_KEYS.locale, locale);
    } catch {
      // ignore quota errors
    }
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

      const snapshot = stateRef.current;
      const activeLocale = snapshot.locale || locale;
      const userMessage: Message = {
        id: createId("m"),
        role: "user",
        text: trimmed || (media ? (activeLocale === "fr" ? "Analyse cette photo." : "Analyze this photo.") : ""),
        at: Date.now(),
        media,
      };

      const botMessageId = createId("m");
      const local = runLocalAgent({
        text: userMessage.text,
        bots: snapshot.bots,
        activeBotId: botId,
        locale: activeLocale,
        sheets: snapshot.sheets,
        media,
      });

      const opened = local.autoOpen ? local.openUrl : undefined;
      const localAction = Boolean(!local.needsAi && (local.autoOpen || local.sheet || local.desk || local.media));

      setState((current) => {
        const withUser = { ...current, chat: [...current.chat, userMessage] };
        return applyLocal(withUser, userMessage, local, botMessageId, botId);
      });

      if (opened) {
        window.setTimeout(() => {
          window.location.href = opened;
        }, 120);
      }

      if (!local.needsAi) return;

      // Optional local Ollama when user explicitly armed it (text only)
      if (!media && shouldAskOllama(localAction, ollama)) {
        const ollamaReply = await askOllama({
          config: ollama,
          prompt: userMessage.text,
          locale: activeLocale,
          memory: snapshot.memory,
        });
        if (ollamaReply) {
          setState((current) =>
            updateBotReply(current, botMessageId, { text: ollamaReply, model: ollama.model }),
          );
          return;
        }
      }

      // Real cloud AI agent (/api/agent)
      const history = snapshot.chat
        .slice(-10)
        .filter((m) => m.role === "user" || m.role === "bot")
        .map((m) => ({
          role: m.role === "user" ? "user" : "assistant",
          content: m.text,
        }));

      try {
        const response = await fetch("/api/agent", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            prompt: userMessage.text,
            history,
            locale: activeLocale,
            botId: botId ?? local.botId,
            memory: snapshot.memory.slice(0, 10).map((m) => m.text),
            files: snapshot.files.slice(0, 4).map((f) => ({ name: f.name, body: f.body })),
            image: media?.kind === "image" && media.url.startsWith("data:image/") ? media.url : undefined,
          }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          reply?: string;
          model?: string;
          open?: string | null;
          media?: Message["media"] | null;
          error?: string;
        };

        const replyText =
          (data.reply && data.reply.trim()) ||
          (activeLocale === "fr"
            ? "Je n’ai pas reçu de réponse du serveur IA. Réessaie."
            : "No reply received from the AI server. Please try again.");

        setState((current) =>
          updateBotReply(current, botMessageId, {
            text: replyText,
            model: data.model || "XA1 AI",
            openUrl: data.open ?? null,
            openLabel: data.open ? (activeLocale === "fr" ? "Ouvrir" : "Open") : undefined,
            media: data.media ?? null,
          }),
        );
      } catch {
        setState((current) =>
          updateBotReply(current, botMessageId, {
            text:
              activeLocale === "fr"
                ? "Erreur réseau vers l’agent IA. Vérifie ta connexion et réessaie."
                : "Network error reaching the AI agent. Check your connection and try again.",
            model: "XA1",
          }),
        );
      }
    },
    [locale, ollama],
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
