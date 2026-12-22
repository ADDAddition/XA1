"use client";

import { useState } from "react";
import {
  buildSandboxCallbackUrl,
  buildSandboxPayload,
  describeActionStep,
} from "@/lib/ios-actions";
import type { IosActionStep, Locale } from "@/lib/types";

export function ActionCard({
  steps,
  locale,
  onSaveMacro,
}: {
  steps: IosActionStep[];
  locale: Locale;
  onSaveMacro?: (name: string, steps: IosActionStep[]) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const fr = locale === "fr";
  const returnUrl =
    typeof window !== "undefined" ? `${window.location.origin}/app` : "https://xa1.ai/app";
  const callbackUrl = buildSandboxCallbackUrl(steps, returnUrl);
  const payloadJson = JSON.stringify(buildSandboxPayload(steps, returnUrl), null, 2);

  return (
    <div className="mt-2.5 rounded-2xl border border-white/12 bg-black/55 p-3 text-left">
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#64d2ff]">
        <span>⚡ Sandbox XA1 · {steps.length} {fr ? (steps.length > 1 ? "étapes" : "étape") : (steps.length > 1 ? "steps" : "step")}</span>
      </div>
      <ol className="mt-2 space-y-1.5">
        {steps.map((step, index) => {
          const info = describeActionStep(step, locale);
          return (
            <li
              key={`${step.action}-${index}`}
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
                    className="mt-1 inline-block text-[11px] font-semibold text-[#64d2ff] underline"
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
          className="flex-1 rounded-full bg-[#0a84ff] px-3 py-1.5 text-center text-[12px] font-semibold text-white"
        >
          {fr ? "Exécuter sur iPhone" : "Run on iPhone"}
        </a>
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
              const defaultName = `${firstInfo.title} (${steps.length})`;
              onSaveMacro(defaultName, steps);
              setSaved(true);
              window.setTimeout(() => setSaved(false), 2000);
            }}
            className="rounded-full bg-[#30d158]/20 px-3 py-1.5 text-[12px] font-medium text-[#30d158]"
          >
            {saved ? (fr ? "Macro sauvée ✓" : "Saved ✓") : fr ? "Sauvegarder en macro" : "Save macro"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
