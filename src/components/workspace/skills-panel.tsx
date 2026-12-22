"use client";

import { useEffect, useState } from "react";
import { getDeviceId } from "@/lib/bg-queue";
import { XA1_SKILLS } from "@/lib/skills";
import type { Locale } from "@/lib/types";

type KvMem = { id: string; text: string; at: number };

export function SkillsButton({ locale, compact }: { locale: Locale; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"tools" | "memory">("tools");
  const [memories, setMemories] = useState<KvMem[]>([]);
  const [memInput, setMemInput] = useState("");
  const [loadingMem, setLoadingMem] = useState(false);
  const fr = locale === "fr";

  async function refreshMemory() {
    const id = getDeviceId();
    if (!id) return;
    setLoadingMem(true);
    try {
      const res = await fetch("/api/memory?device=" + encodeURIComponent(id), { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { items?: KvMem[] };
        setMemories(Array.isArray(data.items) ? data.items : []);
      }
    } finally {
      setLoadingMem(false);
    }
  }

  async function addMem() {
    const clean = memInput.trim();
    const id = getDeviceId();
    if (!clean || !id) return;
    setMemInput("");
    const res = await fetch("/api/memory", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ deviceId: id, text: clean }),
    });
    if (res.ok) {
      const data = (await res.json()) as { items?: KvMem[] };
      setMemories(Array.isArray(data.items) ? data.items : []);
    }
  }

  async function delMem(memId: string) {
    const id = getDeviceId();
    if (!id) return;
    const res = await fetch("/api/memory?device=" + encodeURIComponent(id) + "&id=" + encodeURIComponent(memId), {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { items?: KvMem[] };
      setMemories(Array.isArray(data.items) ? data.items : []);
    }
  }

  useEffect(() => {
    if (!open) return;
    if (view === "memory") void refreshMemory();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, view]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={fr ? "Outils et mémoire" : "Tools and memory"}
        title={fr ? "Outils et mémoire" : "Tools and memory"}
        className={
          compact
            ? "flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/[0.06] hover:text-white"
            : "inline-flex items-center gap-1 rounded-full bg-[#1c1c1e] px-2.5 py-1.5 text-xs text-white/80"
        }
      >
        {compact ? (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
          </svg>
        ) : (
          <>
            <span aria-hidden="true">✦</span>
            {fr ? "Outils" : "Tools"}
            <span className="text-white/40">{XA1_SKILLS.length}</span>
          </>
        )}
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={fr ? "Outils, Skills & Mémoire" : "Tools, Skills & Memory"}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-white/10 bg-[#111113] p-5 sm:rounded-[28px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[20px] font-semibold tracking-tight">
                  {fr ? "Outils, Skills & Mémoire" : "Tools, Skills & Memory"}
                </h2>
                <p className="mt-1 text-[13px] text-white/50">
                  {fr
                    ? XA1_SKILLS.length + " outils gratuits actifs automatiquement sur xa1.ai."
                    : XA1_SKILLS.length + " free tools running automatically on xa1.ai."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={fr ? "Fermer" : "Close"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 flex gap-1.5">
              <button
                type="button"
                onClick={() => setView("tools")}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${view === "tools" ? "bg-white text-black" : "bg-white/10 text-white/70"}`}
              >
                {fr ? `Outils (${XA1_SKILLS.length})` : `Tools (${XA1_SKILLS.length})`}
              </button>
              <button
                type="button"
                onClick={() => setView("memory")}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${view === "memory" ? "bg-white text-black" : "bg-white/10 text-white/70"}`}
              >
                {fr ? "Mémoire KV" : "KV Memory"}
              </button>
            </div>

            {view === "tools" ? (
              <ul className="mt-4 space-y-2">
                {XA1_SKILLS.map((skill) => (
                  <li key={skill.id} className="flex items-start gap-3 rounded-2xl bg-white/[0.04] px-3 py-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-[15px]" aria-hidden="true">
                      {skill.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-medium text-white">{fr ? skill.name.fr : skill.name.en}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-white/50">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#30d158]" />
                          {fr ? "Auto" : "Auto"}
                        </span>
                      </div>
                      <div className="text-[12px] leading-relaxed text-white/55">{fr ? skill.detail.fr : skill.detail.en}</div>
                      <div className="mt-0.5 truncate font-mono text-[11px] text-white/35">{skill.endpoint}</div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-[12px] leading-relaxed text-white/50">
                  {fr
                    ? "Mémoire persistante isolée par ton UUID unique (jamais partagée). En mode Direct / Privé, rien n’est lu ni écrit."
                    : "Persistent memory isolated to your unique UUID (never shared). In Direct / Private mode, nothing is read or written."}
                </p>
                <div className="flex gap-2">
                  <input
                    value={memInput}
                    onChange={(e) => setMemInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void addMem(); } }}
                    placeholder={fr ? "Ajouter un fait ou une préférence…" : "Add a fact or preference…"}
                    className="h-10 flex-1 rounded-xl border border-white/10 bg-black px-3 text-[13px] text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void addMem()}
                    className="h-10 rounded-xl bg-white px-3.5 text-xs font-semibold text-black"
                  >
                    {fr ? "Ajouter" : "Add"}
                  </button>
                </div>
                {loadingMem ? (
                  <p className="text-xs text-white/40">{fr ? "Chargement…" : "Loading…"}</p>
                ) : memories.length === 0 ? (
                  <p className="text-xs text-white/40">
                    {fr ? "Aucune mémoire enregistrée pour le moment." : "No saved memories yet."}
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {memories.map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-[13px] text-white/85">
                        <span className="min-w-0 flex-1">{m.text}</span>
                        <button
                          type="button"
                          onClick={() => void delMem(m.id)}
                          aria-label={fr ? "Supprimer" : "Delete"}
                          className="text-xs text-white/45 hover:text-white"
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
