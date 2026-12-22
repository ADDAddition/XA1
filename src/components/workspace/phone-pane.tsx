"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_OLLAMA_MODEL, IPHONE_SHORTCUT_URL, IOS_APPS, OLLAMA_MODELS } from "@/lib/constants";
import { t } from "@/lib/i18n";
import {
  buildSandboxCallbackUrl,
  IOS_ACTION_CATALOG,
  IOS_ACTION_CATEGORIES,
  IOS_ACTION_NAMES,
  type ActionCategoryId,
} from "@/lib/ios-actions";
import { normalizeOllamaUrl, pingOllama } from "@/lib/ollama";
import { xa1ShortcutRecipe } from "@/lib/shortcut-recipe";
import { getDeviceId, peekBackground } from "@/lib/bg-queue";
import { emptySheet } from "@/lib/tables";
import { useWorkspace } from "@/lib/store";
import { DeskRdp } from "./desk-rdp";
import { SheetEditor } from "./sheet-editor";

export function PhonePane() {
  const {
    state,
    locale,
    ollama,
    setOllama,
    send,
    upsertSheet,
    deleteMacro,
    importMacros,
    addHabit,
    removeHabit,
  } = useWorkspace();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [macroExported, setMacroExported] = useState(false);
  const [macroImportText, setMacroImportText] = useState("");
  const [macroImportMsg, setMacroImportMsg] = useState("");
  const [habitInput, setHabitInput] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [pending, setPending] = useState<number | null>(null);
  const [queueCopied, setQueueCopied] = useState(false);

  useEffect(() => {
    setDeviceId(getDeviceId());
    void peekBackground().then(setPending);
  }, []);
  const [catFilter, setCatFilter] = useState<ActionCategoryId | "all">("all");
  const [actionSearch, setActionSearch] = useState("");
  const fr = locale === "fr";
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);
  const returnUrl =
    typeof window !== "undefined" ? `${window.location.origin}/app` : "https://xa1.ai/app";

  const filteredActions = useMemo(() => {
    const q = actionSearch.trim().toLowerCase();
    return IOS_ACTION_NAMES.filter((name) => {
      const meta = IOS_ACTION_CATALOG[name];
      if (catFilter !== "all" && meta.category !== catFilter) return false;
      if (!q) return true;
      return (
        name.toLowerCase().includes(q) ||
        meta.labelFr.toLowerCase().includes(q) ||
        meta.labelEn.toLowerCase().includes(q)
      );
    });
  }, [catFilter, actionSearch]);

  async function activate() {
    setBusy(true);
    const next = {
      ...ollama,
      url: normalizeOllamaUrl(ollama.url),
      model: ollama.model || DEFAULT_OLLAMA_MODEL,
    };
    const ok = await pingOllama(next.url);
    setOllama({ ...next, armed: ok });
    setStatus(
      ok
        ? fr
          ? "Ollama armé. XA1 lui parle ; sinon Core prend le relais."
          : "Ollama armed. XA1 talks to it; Core takes over if it’s down."
        : fr
          ? "Injoignable. Sur Mac, même Wi‑Fi : OLLAMA_HOST=0.0.0.0 OLLAMA_ORIGINS=* ollama serve — URL http://192.168.x.x:11434"
          : "Unreachable. On your Mac, same Wi‑Fi: OLLAMA_HOST=0.0.0.0 OLLAMA_ORIGINS=* ollama serve — URL http://192.168.x.x:11434",
    );
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-lg space-y-5 px-4 pb-10">
      <p className="text-[15px] text-white/50">{copy("iphoneSub")}</p>
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void send(query, "iphone");
              setQuery("");
            }
          }}
          placeholder={
            fr
              ? "Wi-Fi off, luminosité 30%, alarme 7h..."
              : "Wi-Fi off, brightness 30%, alarm 7am..."
          }
          aria-label={copy("iphoneTitle")}
          className="h-12 flex-1 rounded-2xl border border-white/10 bg-[#1c1c1e] px-4 text-[16px]"
        />
        <button
          type="button"
          onClick={() => {
            void send(query, "iphone");
            setQuery("");
          }}
          className="h-12 rounded-2xl bg-white px-4 text-sm font-semibold text-black"
        >
          {copy("iphoneGo")}
        </button>
      </div>

      {/* Programmable Macros */}
      <section className="rounded-3xl bg-[#1c1c1e] p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            ⚡ {fr ? "Macros programmables" : "Programmable Macros"} ({state.macros.length})
          </h2>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(JSON.stringify(state.macros, null, 2));
                setMacroExported(true);
                window.setTimeout(() => setMacroExported(false), 1800);
              } catch {
                // ignore
              }
            }}
            className="text-[12px] text-[#0a84ff]"
          >
            {macroExported ? (fr ? "Copié ✓" : "Copied ✓") : fr ? "Exporter JSON" : "Export JSON"}
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {state.macros.map((macro) => (
            <div
              key={macro.id}
              className="flex items-center justify-between gap-2 rounded-2xl bg-black/50 px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-medium">
                  {macro.icon} {fr ? macro.name : macro.nameEn || macro.name}
                </div>
                <div className="text-[11px] text-white/40">
                  {macro.steps.length} {fr ? "étapes" : "steps"} · {macro.steps.map((s) => s.action).slice(0, 3).join(", ")}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={buildSandboxCallbackUrl(macro.steps, returnUrl)}
                  className="rounded-full bg-[#0a84ff] px-3 py-1 text-[12px] font-semibold text-white"
                >
                  {fr ? "Lancer" : "Run"}
                </a>
                {!macro.builtin ? (
                  <button
                    type="button"
                    onClick={() => deleteMacro(macro.id)}
                    aria-label={fr ? "Supprimer macro" : "Delete macro"}
                    className="rounded-full bg-white/10 px-2 py-1 text-[11px] text-white/60"
                  >
                    ✕
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        <details className="mt-3">
          <summary className="cursor-pointer text-[12px] text-white/45">
            {fr ? "+ Importer une macro (JSON)" : "+ Import macro (JSON)"}
          </summary>
          <textarea
            rows={3}
            value={macroImportText}
            onChange={(e) => setMacroImportText(e.target.value)}
            placeholder='{"name":"Ma routine","steps":[{"action":"wifi","params":{"state":"off"}}]}'
            className="mt-2 w-full rounded-xl border border-white/10 bg-black p-2.5 text-[12px] text-white"
          />
          <button
            type="button"
            onClick={() => {
              const count = importMacros(macroImportText);
              setMacroImportMsg(
                count > 0
                  ? fr
                    ? `${count} macro(s) importée(s) ✓`
                    : `Imported ${count} macro(s) ✓`
                  : fr
                    ? "JSON invalide."
                    : "Invalid JSON.",
              );
              if (count > 0) setMacroImportText("");
            }}
            className="mt-2 h-9 w-full rounded-xl bg-white text-xs font-semibold text-black"
          >
            {fr ? "Importer" : "Import"}
          </button>
          {macroImportMsg ? <p className="mt-1 text-[11px] text-[#30d158]">{macroImportMsg}</p> : null}
        </details>
      </section>

      {/* 80+ iOS Action Catalog (searchable & filterable) */}
      <details className="rounded-3xl bg-[#1c1c1e] px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold">
          🎛️ {fr ? `Catalogue des ${IOS_ACTION_NAMES.length} actions iOS` : `${IOS_ACTION_NAMES.length} iOS Actions Catalog`}
        </summary>
        <div className="mt-3 space-y-2.5">
          <input
            value={actionSearch}
            onChange={(e) => setActionSearch(e.target.value)}
            placeholder={fr ? "Filtrer (ex. wifi, sms, appstore, ocr, ssh…)" : "Filter (e.g. wifi, sms, appstore, ocr, ssh…)"}
            className="h-10 w-full rounded-xl border border-white/10 bg-black px-3 text-[13px] text-white"
          />
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setCatFilter("all")}
              className={`chip ${catFilter === "all" ? "chip-on" : ""}`}
            >
              {fr ? "Tout" : "All"} ({IOS_ACTION_NAMES.length})
            </button>
            {IOS_ACTION_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCatFilter(cat.id)}
                className={`chip ${catFilter === cat.id ? "chip-on" : ""}`}
              >
                {cat.icon} {fr ? cat.labelFr : cat.labelEn}
              </button>
            ))}
          </div>
          <div className="grid max-h-64 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
            {filteredActions.map((name) => {
              const meta = IOS_ACTION_CATALOG[name];
              const step = { action: name, params: meta.sampleParams || {} };
              return (
                <a
                  key={name}
                  href={buildSandboxCallbackUrl([step], returnUrl)}
                  className="flex items-center gap-2 rounded-xl bg-black/55 px-2.5 py-2 text-left text-[12px] hover:bg-white/10"
                >
                  <span>{meta.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-white/90">
                      {fr ? meta.labelFr : meta.labelEn}
                    </div>
                    <div className="truncate text-[10px] text-white/40">{name}</div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </details>

      {/* Learned Habits / Memory */}
      <details className="rounded-3xl bg-[#1c1c1e] px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold">
          🧠 {fr ? `Habitudes apprises (${state.memory.length})` : `Learned Habits (${state.memory.length})`}
        </summary>
        <div className="mt-3 space-y-2">
          <div className="flex gap-2">
            <input
              value={habitInput}
              onChange={(e) => setHabitInput(e.target.value)}
              placeholder={
                fr
                  ? "Ex. J'utilise Waze pour la navigation, Spotify pour la musique"
                  : "e.g. I use Waze for navigation, Spotify for music"
              }
              className="h-10 flex-1 rounded-xl border border-white/10 bg-black px-3 text-[13px] text-white"
            />
            <button
              type="button"
              onClick={() => {
                addHabit(habitInput);
                setHabitInput("");
              }}
              className="h-10 rounded-xl bg-white px-3 text-xs font-semibold text-black"
            >
              {fr ? "Ajouter" : "Add"}
            </button>
          </div>
          {state.memory.length === 0 ? (
            <p className="text-[12px] text-white/40">
              {fr
                ? "Apprends à XA1 tes apps préférées et routines (ou tape /habitude dans le chat)."
                : "Teach XA1 your favorite apps and routines (or type /habitude in chat)."}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {state.memory.map((note) => (
                <li
                  key={note.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-black/50 px-3 py-2 text-[12px] text-white/80"
                >
                  <span className="min-w-0 flex-1">{note.text}</span>
                  <button
                    type="button"
                    onClick={() => removeHabit(note.id)}
                    className="text-white/40 hover:text-white"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>

      <div className="grid grid-cols-4 gap-x-2 gap-y-4">
        {IOS_APPS.map((app) => (
          <a key={app.id} href={app.url} className="flex flex-col items-center gap-1.5">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[16px] text-[22px] shadow-inner"
              style={{ background: app.tint }}
            >
              {app.glyph}
            </span>
            <span className="max-w-[72px] truncate text-center text-[11px] text-white/80">
              {locale === "fr" ? app.label : app.labelEn}
            </span>
          </a>
        ))}
      </div>

      {/* Zero-popup setup + background queue guide */}
      <section className="rounded-3xl border border-white/10 bg-[#111113] p-4">
        <h2 className="text-[15px] font-semibold text-white">
          {fr ? "Zéro popup (1 seule fois sur iPhone)" : "Zero pop-ups (one-time iPhone setup)"}
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-white/55">
          {fr
            ? "Ces réglages se font une seule fois. Ensuite, Sandbox XA1 enchaîne les actions sans te redemander la permission."
            : "Do these once. After that, Sandbox XA1 runs actions without asking for permission again."}
        </p>
        <ol className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-white/75">
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold">1</span>
            <span>
              {fr ? "Ouvre " : "Open "}
              <strong className="font-semibold text-white">
                {fr ? "Réglages → Apps → Raccourcis → Avancé" : "Settings → Apps → Shortcuts → Advanced"}
              </strong>
              {fr ? " et active :" : " and turn on:"}
              <span className="mt-1.5 flex flex-wrap gap-1.5">
                {(fr
                  ? ["Autoriser l’exécution de scripts", "Autoriser le partage de grandes quantités de données", "Autoriser la suppression sans confirmation"]
                  : ["Allow Running Scripts", "Allow Sharing Large Amounts of Data", "Allow Deleting Without Confirmation"]
                ).map((label) => (
                  <span key={label} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[12px] text-white/80">
                    {label}
                  </span>
                ))}
              </span>
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold">2</span>
            <span>
              {fr
                ? "Au premier lancement de « Sandbox XA1 » depuis xa1.ai, iOS demande l’autorisation d’ouvrir le raccourci : choisis "
                : "The first time “Sandbox XA1” is launched from xa1.ai, iOS asks for permission to open the shortcut: choose "}
              <strong className="font-semibold text-white">{fr ? "Toujours autoriser" : "Always Allow"}</strong>.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold">3</span>
            <span>
              {fr
                ? "Si une action précise redemande une confirmation, touche « Toujours autoriser » sur cette demande."
                : "If a specific action asks for confirmation again, tap “Always Allow” on that prompt."}
            </span>
          </li>
        </ol>

        <div className="mt-4 border-t border-white/[0.08] pt-3.5">
          <h3 className="text-[14px] font-semibold text-white">
            {fr ? "File arrière-plan : enchaîner les actions sans ouvrir xa1.ai" : "Background queue: chain actions without opening xa1.ai"}
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">
            {fr
              ? "Le bouton « File arrière-plan » d’une carte d’actions empile les étapes. Sur ordinateur ou Android, ou quand le mode Fluide est désactivé, un plan de 2 étapes ou plus est empilé automatiquement."
              : "The “Background queue” button on an action card stacks the steps. On desktop or Android, or when Fluid mode is off, a plan with 2 or more steps is queued automatically."}
          </p>
          <ol className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-white/75">
            <li>
              {fr ? "1. Dans l’app Raccourcis, crée une " : "1. In the Shortcuts app, create a "}
              <strong className="font-semibold text-white">{fr ? "Automatisation personnelle" : "Personal Automation"}</strong>
              {fr
                ? " (ex. heure, arrivée, chargeur, ou bouton Action) et choisis "
                : " (for example time of day, arrival, charger, or Action Button) and choose "}
              <strong className="font-semibold text-white">{fr ? "Exécuter immédiatement" : "Run Immediately"}</strong>
              {fr ? ", sans « Aviser lors de l’exécution »." : ", with “Notify When Run” turned off."}
            </li>
            <li>
              {fr ? "2. Ajoute l’action " : "2. Add the "}
              <strong className="font-semibold text-white">{fr ? "Obtenir le contenu de l’URL" : "Get Contents of URL"}</strong>
              {fr ? " avec cette adresse (GET) :" : " action with this address (GET):"}
              <code className="mt-1.5 block break-all rounded-xl bg-black/60 px-3 py-2 font-mono text-[12px] text-white/85">
                {"https://xa1.ai/api/queue?device=" + (deviceId || "…")}
              </code>
            </li>
            <li>
              {fr
                ? "3. Récupère la valeur « steps » du dictionnaire, puis fais "
                : "3. Get the “steps” value from the dictionary, then "}
              <strong className="font-semibold text-white">{fr ? "Répéter avec chaque élément" : "Repeat with Each"}</strong>
              {fr
                ? " : dans la boucle, exécute chaque étape comme dans Sandbox XA1 (Mode 1)."
                : ": inside the loop, run each step as in Sandbox XA1 (Mode 1)."}
            </li>
            <li>
              {fr
                ? "4. La file est vidée à chaque lecture et conservée 24 h. "
                : "4. The queue is cleared each time it is read and kept for 24 h. "}
              {pending !== null
                ? fr
                  ? "En attente actuellement : " + pending + "."
                  : "Currently pending: " + pending + "."
                : ""}
            </li>
          </ol>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText("https://xa1.ai/api/queue?device=" + deviceId);
                setQueueCopied(true);
                window.setTimeout(() => setQueueCopied(false), 1600);
              } catch {
                // ignore clipboard errors
              }
            }}
            className="mt-3 h-10 w-full rounded-2xl border border-white/12 text-[13px] font-medium text-white/85"
          >
            {queueCopied ? (fr ? "Lien copié ✓" : "Link copied ✓") : fr ? "Copier le lien de ma file" : "Copy my queue link"}
          </button>
        </div>
      </section>

      <a
        href={IPHONE_SHORTCUT_URL}
        className="flex h-12 items-center justify-center rounded-2xl border border-white/12 text-sm"
      >
        {copy("shortcut")}
      </a>
      <details className="rounded-3xl bg-[#1c1c1e] px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">{copy("shortcutRecipeTitle")}</summary>
        <pre className="mt-3 whitespace-pre-wrap text-[12px] leading-relaxed text-white/55">
          {xa1ShortcutRecipe(locale)}
        </pre>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(xa1ShortcutRecipe(locale));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          }}
          className="mt-3 h-10 w-full rounded-2xl bg-white text-sm font-semibold text-black"
        >
          {copied ? copy("copied") : copy("copyRecipe")}
        </button>
      </details>
      <p className="text-[12px] leading-relaxed text-white/35">{copy("phoneHonest")}</p>

      <details className="rounded-3xl bg-[#1c1c1e] px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">{copy("filesTitle")}</summary>
        <div className="mt-3 space-y-3">
          <button
            type="button"
            onClick={() => upsertSheet(emptySheet(fr ? "Nouveau tableau" : "New sheet"))}
            className="h-10 w-full rounded-2xl bg-white text-sm font-semibold text-black"
          >
            {copy("newSheet")}
          </button>
          {state.sheets.map((sheet) => (
            <SheetEditor key={sheet.id} sheet={sheet} />
          ))}
        </div>
      </details>

      <details className="rounded-3xl bg-[#1c1c1e] px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">{copy("deskTitle")}</summary>
        <div className="mt-3">
          <DeskRdp />
        </div>
      </details>

      <section className="rounded-3xl border border-white/10 bg-[#111] p-4">
        <div className="text-[11px] uppercase tracking-[0.16em] text-white/35">Ollama</div>
        <p className="mt-2 text-[13px] leading-relaxed text-white/50">{copy("ollamaHelp")}</p>
        <label className="mt-3 block text-[11px] text-white/40">
          URL
          <input
            value={ollama.url}
            onChange={(event) => setOllama({ ...ollama, url: event.target.value, armed: false })}
            className="mt-1 h-11 w-full rounded-2xl border border-white/10 bg-black px-3 text-[15px]"
            aria-label="Ollama URL"
          />
        </label>
        <label className="mt-3 block text-[11px] text-white/40">
          {fr ? "Modèle" : "Model"}
          <select
            value={ollama.model}
            onChange={(event) => setOllama({ ...ollama, model: event.target.value, armed: false })}
            className="mt-1 h-11 w-full rounded-2xl border border-white/10 bg-black px-3 text-[15px]"
          >
            {OLLAMA_MODELS.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={busy}
          onClick={() => void activate()}
          className="mt-3 h-11 w-full rounded-2xl bg-white text-sm font-semibold text-black disabled:opacity-50"
        >
          {ollama.armed ? (fr ? "Armé — réutiliser" : "Armed — reuse") : copy("activateOnce")}
        </button>
        {status ? <p className="mt-2 text-[12px] text-white/45">{status}</p> : null}
        {ollama.armed ? (
          <p className="mt-2 text-[12px] text-[#30d158]">
            {fr ? `Actif · ${ollama.model}` : `Live · ${ollama.model}`}
          </p>
        ) : null}
      </section>
    </div>
  );
}
