"use client";

import { useState } from "react";
import {
  buildSandboxCallbackUrl,
  buildSandboxPayload,
  describeActionStep,
} from "@/lib/ios-actions";
import { enqueueBackground } from "@/lib/bg-queue";
import type { IosActionStep, Locale } from "@/lib/types";

export function ActionCard({
  steps,
  locale,
  launched,
  queued,
  onSaveMacro,
}: {
  steps: IosActionStep[];
  locale: Locale;
  launched?: boolean;
  queued?: boolean;
  onSaveMacro?: (name: string, steps: IosActionStep[]) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [bg, setBg] = useState<"idle" | "busy" | "done" | "error">(queued ? "done" : "idle");
  const [expanded, setExpanded] = useState(false);
  const fr = locale === "fr";
  const returnUrl =
    typeof window !== "undefined" ? window.location.origin + "/app" : "https://xa1.ai/app";
  const callbackUrl = buildSandboxCallbackUrl(steps, returnUrl);
  const payloadJson = JSON.stringify(buildSandboxPayload(steps, returnUrl), null, 2);
  const count = steps.length + " " + (fr ? (steps.length > 1 ? "étapes" : "étape") : steps.length > 1 ? "steps" : "step");

  async function sendToQueue() {
    if (bg === "busy" || bg === "done") return;
    setBg("busy");
    const first = describeActionStep(steps[0], locale);
    const ok = await enqueueBackground(steps, first.title + (steps.length > 1 ? " +" + (steps.length - 1) : ""));
    setBg(ok ? "done" : "error");
  }

  const bgLabel =
    bg === "done"
      ? fr ? "En file ✓" : "Queued ✓"
      : bg === "busy"
        ? "…"
        : bg === "error"
          ? fr ? "Échec, réessaie" : "Failed, retry"
          : fr ? "File arrière-plan" : "Background queue";

  if ((launched || queued) && !expanded) {
    return (
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-left">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[12px] font-medium text-white/85">
          <span aria-hidden="true">⚡</span>
          {launched ? (fr ? "Lancé sur iPhone" : "Launched on iPhone") : fr ? "Ajouté à la file arrière-plan" : "Added to background queue"}
          <span className="text-white/40">· {count}</span>
        </span>
        <a
          href={callbackUrl}
          className="inline-flex items-center rounded-full border border-white/10 px-3 py-1.5 text-[12px] font-medium text-white/75"
        >
          {launched ? (fr ? "Rejouer" : "Replay") : fr ? "Lancer maintenant" : "Run now"}
        </a>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center rounded-full px-2 py-1.5 text-[12px] text-white/45"
        >
          {fr ? "Détails" : "Details"}
        </button>
      </div>
    );
  }

  return (
    <div className="mt-2.5 rounded-2xl border border-white/12 bg-[#111113] p-3 text-left">
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-white/55">
        <span>⚡ Sandbox XA1 · {count}</span>
        {launched || queued ? (
          <button type="button" onClick={() => setExpanded(false)} className="normal-case tracking-normal text-white/45">
            {fr ? "Réduire" : "Collapse"}
          </button>
        ) : null}
      </div>
      <ol className="mt-2 space-y-1.5">
        {steps.map((step, index) => {
          const info = describeActionStep(step, locale);
          return (
            <li
              key={step.action + "-" + index}
              className="flex items-start gap-2 rounded-xl bg-white/5 px-2.5 py-1.5 text-[13px]"
            >
              <span className="shrink-0 text-[14px]">{info.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="font-medium text-white/95">
                  {index + 1}. {info.title}
                </div>
                {info.detail ? (
                  <div className="truncate text-[11px] text-white/50">{info.detail}</div>
                ) : null}
                {info.directUrl ? (
                  <a
                    href={info.directUrl}
                    className="mt-1 inline-block text-[11px] font-semibold text-white/80 underline"
                  >
                    {step.action === "appstore_search"
                      ? fr
                        ? "Ouvrir directement l’App Store →"
                        : "Open App Store directly →"
                      : info.directUrl}
                  </a>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <a
          href={callbackUrl}
          className="flex-1 rounded-full bg-white px-3 py-1.5 text-center text-[12px] font-semibold text-black"
        >
          {launched ? (fr ? "Rejouer sur iPhone" : "Replay on iPhone") : fr ? "Exécuter sur iPhone" : "Run on iPhone"}
        </a>
        <button
          type="button"
          onClick={() => void sendToQueue()}
          disabled={bg === "busy" || bg === "done"}
          className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[12px] font-medium text-white/80 disabled:opacity-70"
        >
          {bgLabel}
        </button>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(payloadJson);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            } catch {
              // ignore clipboard errors
            }
          }}
          className="rounded-full bg-white/12 px-3 py-1.5 text-[12px] font-medium text-white/85"
        >
          {copied ? (fr ? "Copié ✓" : "Copied ✓") : fr ? "Copier JSON" : "Copy JSON"}
        </button>
        {onSaveMacro ? (
          <button
            type="button"
            onClick={() => {
              const firstInfo = describeActionStep(steps[0], locale);
              const defaultName = firstInfo.title + " (" + steps.length + ")";
              onSaveMacro(defaultName, steps);
              setSaved(true);
              window.setTimeout(() => setSaved(false), 2000);
            }}
            className="rounded-full bg-white/12 px-3 py-1.5 text-[12px] font-medium text-white/85"
          >
            {saved ? (fr ? "Macro sauvée ✓" : "Saved ✓") : fr ? "Sauvegarder en macro" : "Save macro"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
