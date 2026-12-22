"use client";
import { detectBrowserLocale, resolveInitialLocale, saveLocaleChoice } from "./locales";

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
import { enqueueBackground, getDeviceId } from "./bg-queue";
import { createDefaultBots } from "./bots";
import { STORAGE_KEYS } from "./constants";
import { buildSandboxCallbackUrl, DEFAULT_MACROS, extractActionsBlock, sanitizeActionSteps } from "./ios-actions";
import { extractMemory, mergeMemory } from "./memory";
import { askOllama, readOllama, shouldAskOllama, writeOllama } from "./ollama";
import { enqueueActions, nextQueuedAction } from "./pending";
import { applyTablePatch } from "./tables";
import type {
  AgentResult,
  BotId,
  DeskSession,
  IosActionStep,
  Job,
  JobStatus,
  Locale,
  Macro,
  GeneratedFile,
  Message,
  ModelMode,
  OllamaConfig,
  ToolLogEntry,
  Sheet,
  TablePatch,
  WebSource,
  WorkspaceState,
} from "./types";
import { assertNever } from "./types";


export function isAppleMobile(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  // iPadOS desktop-class UA
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

const WorkspaceContext = createContext<WorkspaceApi | null>(null);

export type WorkspaceApi = {
  state: WorkspaceState;
  locale: Locale;
  ollama: OllamaConfig;
  setLocale: (locale: Locale) => void;
  setLocaleAuto: () => void;
  localeMode: "auto" | "manual";
  send: (text: string, botId?: BotId, media?: Message["media"], options?: { voice?: boolean }) => Promise<void>;
  runQueued: () => void;
  addDesk: (desk: DeskSession) => void;
  upsertSheet: (sheet: Sheet) => void;
  patchSheet: (id: string, patch: TablePatch) => void;
  setJobStatus: (id: string, status: JobStatus) => void;
  toggleAlwaysOn: () => void;
  toggleFluidMode: () => void;
  setModelMode: (mode: ModelMode) => void;
  toggleThinking: () => void;
  setOllama: (config: OllamaConfig) => void;
  addFile: (file: { name: string; body: string }) => void;
  addMacro: (macro: { name: string; icon?: string; steps: IosActionStep[] }) => void;
  deleteMacro: (id: string) => void;
  importMacros: (rawJson: string) => number;
  addHabit: (habit: string) => void;
  removeHabit: (id: string) => void;
  reset: () => void;
};

function mergeMacros(saved: unknown): Macro[] {
  const custom: Macro[] = [];
  if (Array.isArray(saved)) {
    for (const item of saved) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Partial<Macro>;
      if (rec.builtin) continue;
      const steps = sanitizeActionSteps(rec.steps);
      if (!rec.name || steps.length === 0) continue;
      custom.push({
        id: String(rec.id || createId("mac")),
        name: String(rec.name).slice(0, 80),
        icon: String(rec.icon || "⚡").slice(0, 4),
        steps,
      });
    }
  }
  return [...custom, ...DEFAULT_MACROS];
}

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
    macros: [...DEFAULT_MACROS],
    alwaysOn: true,
    fluidMode: true,
    modelMode: "auto",
    showThinking: true,
    locale,
  };
}

function readLocale(): Locale {
  return resolveInitialLocale().locale;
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
      macros: mergeMacros(parsed.macros),
      locale,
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
    actions: local.actions,
    sources: local.sources,
    sheetId: local.sheet?.id,
    queued: local.queued,
    pending: Boolean(local.needsAi),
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
    actions?: IosActionStep[];
    sources?: WebSource[];
    habits?: string[];
    reasoning?: string;
    toolLog?: ToolLogEntry[];
    files?: GeneratedFile[];
    pending?: boolean;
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
          actions: patch.actions && patch.actions.length > 0 ? patch.actions : message.actions,
          sources: patch.sources && patch.sources.length > 0 ? patch.sources : message.sources,
          reasoning: patch.reasoning !== undefined ? patch.reasoning : message.reasoning,
          toolLog: patch.toolLog !== undefined ? patch.toolLog : message.toolLog,
          files: patch.files !== undefined ? patch.files : message.files,
          pending: patch.pending !== undefined ? patch.pending : false,
        }
      : message;

  let nextMemory = current.memory;
  if (patch.habits && patch.habits.length > 0) {
    for (const h of patch.habits) {
      nextMemory = mergeMemory(nextMemory, h);
    }
  }

  return {
    ...current,
    memory: nextMemory,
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
  const [localeMode, setLocaleMode] = useState<"auto" | "manual">("auto");
  const [state, setState] = useState<WorkspaceState>(() => emptyState("en"));
  const [ollama, setOllamaState] = useState<OllamaConfig>(readOllama);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const initial = resolveInitialLocale();
    const initialLocale = initial.locale;
    setLocaleMode(initial.mode);
    let loaded = loadState(initialLocale);

    // Handle x-callback-url return from Sandbox XA1 (?xa1_result=...)
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const result = params.get("xa1_result");
      if (result) {
        const steps = params.get("xa1_steps");
        const fr = (loaded.locale || initialLocale) === "fr";
        const text =
          result === "ok"
            ? fr
              ? `Sandbox XA1 terminé sur ton iOS${steps ? ` (${steps} étapes)` : ""}.`
              : `Sandbox XA1 finished on your iOS${steps ? ` (${steps} steps)` : ""}.`
            : result === "cancelled"
              ? fr
                ? "Exécution Sandbox XA1 annulée sur iOS."
                : "Sandbox XA1 execution cancelled on iOS."
              : fr
                ? `Retour Sandbox XA1 : ${result.slice(0, 300)}`
                : `Sandbox XA1 return: ${result.slice(0, 300)}`;
        loaded = {
          ...loaded,
          chat: [
            ...loaded.chat,
            { id: createId("m"), role: "bot", text, at: Date.now(), model: "Sandbox XA1" },
          ],
        };
        params.delete("xa1_result");
        params.delete("xa1_steps");
        const cleanQuery = params.toString();
        const nextUrl = window.location.pathname + (cleanQuery ? `?${cleanQuery}` : "");
        window.history.replaceState({}, "", nextUrl);
      }
    }

    setLocaleState(initialLocale);
    setState(loaded);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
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
    saveLocaleChoice(next);
    setLocaleMode("manual");
    setLocaleState(next);
    setState((current) => ({ ...current, locale: next }));
  }, []);
  const setLocaleAuto = useCallback(() => {
    saveLocaleChoice("auto");
    setLocaleMode("auto");
    const next = detectBrowserLocale();
    setLocaleState(next);
    setState((current) => ({ ...current, locale: next }));
  }, []);

  const setOllama = useCallback((config: OllamaConfig) => {
    setOllamaState(config);
    writeOllama(config);
  }, []);

  const send = useCallback(
    async (text: string, botId?: BotId, media?: Message["media"], options?: { voice?: boolean }) => {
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
        ...(options?.voice ? { voice: true } : {}),
      };

      const botMessageId = createId("m");
      const local = runLocalAgent({
        text: userMessage.text,
        bots: snapshot.bots,
        activeBotId: botId,
        locale: activeLocale,
        sheets: snapshot.sheets,
        macros: snapshot.macros,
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

      if (!local.needsAi) {
        // Slash commands / local intents that produced Sandbox XA1 steps.
        if (!opened) autoLaunchActions(botMessageId, local.actions);
        return;
      }

      if (!media && !local.forceWeb && shouldAskOllama(localAction, ollama)) {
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
            mode: snapshot.modelMode || "auto",
            deviceId: snapshot.modelMode === "direct" ? "" : getDeviceId(),
            forceWeb: Boolean(local.forceWeb),
            memory: snapshot.modelMode === "direct" ? [] : snapshot.memory.slice(0, 15).map((m) => m.text),
            files: snapshot.files.slice(0, 4).map((f) => ({ name: f.name, body: f.body })),
            image: media?.kind === "image" && media.url.startsWith("data:image/") ? media.url : undefined,
          }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          reply?: string;
          model?: string;
          open?: string | null;
          media?: Message["media"] | null;
          actions?: IosActionStep[];
          sources?: WebSource[];
          habits?: string[];
          reasoning?: string;
          toolLog?: ToolLogEntry[];
          files?: GeneratedFile[];
        };

        // Client safety net: never display raw action JSON; recover actions from any leftover block.
        const extractedFromReply = extractActionsBlock(String(data.reply ?? ""));
        const mergedActions = sanitizeActionSteps([
          ...(Array.isArray(data.actions) ? data.actions : []),
          ...extractedFromReply.actions,
        ]);
        const extractedText = extractedFromReply.cleanText;
        const punctuationOnly = /^[\s\[\]{}(),.;:]*$/.test(extractedText);
        const cleanReply =
          (punctuationOnly ? "" : extractedText) ||
          (mergedActions.length > 0
            ? activeLocale === "fr"
              ? "C’est prêt : je lance l’action sur ton appareil iOS."
              : "Done — running the action on your iOS device."
            : "");
        const replyText =
          cleanReply ||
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
            actions: mergedActions,
            sources: Array.isArray(data.sources) ? data.sources : [],
            habits: Array.isArray(data.habits) ? data.habits : [],
            reasoning: typeof data.reasoning === "string" ? data.reasoning : "",
            toolLog: Array.isArray(data.toolLog) ? data.toolLog : [],
            files: Array.isArray(data.files) ? data.files : [],
            pending: false,
          }),
        );
        if (!data.open) autoLaunchActions(botMessageId, mergedActions);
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

  /**
   * Fluid mode: right after a reply produced by a real user send, run all Sandbox XA1
   * steps in one x-callback-url. Only on iOS/iPad (shortcuts:// does not exist elsewhere),
   * never on page load or navigation.
   */
  const autoLaunchActions = useCallback((botMessageId: string, actions?: IosActionStep[]) => {
    const steps = (actions ?? []).filter((step) => step.action !== "learn_habit");
    if (steps.length === 0) return;
    const markWith = (key: "launched" | "bgQueued") => {
      const mark = (message: Message): Message =>
        message.id === botMessageId ? { ...message, [key]: true } : message;
      setState((current) => ({
        ...current,
        chat: current.chat.map(mark),
        bots: current.bots.map((bot) => ({ ...bot, log: bot.log.map(mark) })),
      }));
    };
    const fluid = stateRef.current.fluidMode !== false;
    if (!fluid) return;
    const label = steps.map((step) => step.action).join(", ").slice(0, 120);
    // Always mirror into /api/queue in Fluid mode so background iOS automation can also pick it up
    void enqueueBackground(steps, label).then((ok) => {
      if (ok && !isAppleMobile()) markWith("bgQueued");
    });
    if (isAppleMobile()) {
      markWith("launched");
      const url = buildSandboxCallbackUrl(steps, window.location.origin + "/app");
      window.setTimeout(() => {
        window.location.href = url;
      }, 280);
    }
  }, []);

  const toggleFluidMode = useCallback(() => {
    setState((current) => ({ ...current, fluidMode: current.fluidMode === false }));
  }, []);

  const setModelMode = useCallback((mode: ModelMode) => {
    setState((current) => ({ ...current, modelMode: mode }));
  }, []);

  const toggleThinking = useCallback(() => {
    setState((current) => ({ ...current, showThinking: current.showThinking === false }));
  }, []);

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

  const addMacro = useCallback((macro: { name: string; icon?: string; steps: IosActionStep[] }) => {
    const cleanSteps = sanitizeActionSteps(macro.steps);
    if (cleanSteps.length === 0) return;
    const item: Macro = {
      id: createId("mac"),
      name: macro.name.trim().slice(0, 80) || "Macro XA1",
      icon: macro.icon || "⚡",
      steps: cleanSteps,
    };
    setState((current) => ({
      ...current,
      macros: [item, ...current.macros].slice(0, 40),
    }));
  }, []);

  const deleteMacro = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      macros: current.macros.filter((m) => m.id !== id || m.builtin),
    }));
  }, []);

  const importMacros = useCallback((rawJson: string): number => {
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const added: Macro[] = [];
      for (const item of list) {
        if (!item || typeof item !== "object") continue;
        const rec = item as Partial<Macro>;
        const steps = sanitizeActionSteps(rec.steps);
        if (steps.length === 0) continue;
        added.push({
          id: createId("mac"),
          name: String(rec.name || "Macro importée").slice(0, 80),
          icon: String(rec.icon || "⚡").slice(0, 4),
          steps,
        });
      }
      if (added.length > 0) {
        setState((current) => ({
          ...current,
          macros: [...added, ...current.macros].slice(0, 40),
        }));
      }
      return added.length;
    } catch {
      return 0;
    }
  }, []);

  const addHabit = useCallback((habit: string) => {
    const clean = habit.trim();
    if (!clean) return;
    setState((current) => ({
      ...current,
      memory: mergeMemory(current.memory, clean),
    }));
  }, []);

  const removeHabit = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      memory: current.memory.filter((m) => m.id !== id),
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
      setLocaleAuto,
      localeMode,
      send,
      runQueued,
      addDesk,
      upsertSheet,
      patchSheet,
      setJobStatus,
      toggleAlwaysOn,
      toggleFluidMode,
      setModelMode,
      toggleThinking,
      setOllama,
      addFile,
      addMacro,
      deleteMacro,
      importMacros,
      addHabit,
      removeHabit,
      reset,
    }),
    [
      state,
      locale,
      ollama,
      setLocale,
      setLocaleAuto,
      localeMode,
      send,
      runQueued,
      addDesk,
      upsertSheet,
      patchSheet,
      setJobStatus,
      toggleAlwaysOn,
      toggleFluidMode,
      setModelMode,
      toggleThinking,
      setOllama,
      addFile,
      addMacro,
      deleteMacro,
      importMacros,
      addHabit,
      removeHabit,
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
