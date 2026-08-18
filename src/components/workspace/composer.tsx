"use client";

import { FormEvent, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import type { Locale, Message } from "@/lib/types";

type ComposerProps = {
  locale: Locale;
  onSend: (text: string, media?: Message["media"]) => void;
  onPhoto?: () => void;
  onFile?: () => void;
  onSearch?: () => void;
  alwaysOn: boolean;
  onToggleLive: () => void;
};

export function Composer({
  locale,
  onSend,
  onPhoto,
  onFile,
  onSearch,
  alwaysOn,
  onToggleLive,
}: ComposerProps) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const fr = locale === "fr";

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const next = text.trim();
    if (!next) return;
    onSend(next);
    setText("");
  }

  function voice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = locale === "fr" ? "fr-FR" : "en-US";
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      setText(spoken);
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    setListening(true);
    recognition.start();
  }

  return (
    <div className="border-t border-white/8 bg-black/88 backdrop-blur-2xl">
      <div className="flex gap-2 overflow-x-auto px-3 pb-1 pt-2 no-scrollbar">
        <button
          type="button"
          onClick={onToggleLive}
          className={`chip ${alwaysOn ? "chip-on" : ""}`}
        >
          {fr ? "Agent on" : "Agent on"}
        </button>
        <button type="button" onClick={() => cameraRef.current?.click()} className="chip">
          {fr ? "Photo" : "Photo"}
        </button>
        <button type="button" onClick={onFile} className="chip">
          {fr ? "Fichier" : "File"}
        </button>
        <button type="button" onClick={onSearch} className="chip">
          {fr ? "Chercher" : "Search"}
        </button>
      </div>
      <form onSubmit={submit} className="flex items-end gap-2 px-3 pb-2 pt-1">
        <button
          type="button"
          onClick={voice}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
            listening ? "bg-[#ff453a] text-white" : "bg-[#2c2c2e] text-white"
          }`}
          aria-label={fr ? "Micro" : "Mic"}
        >
          <MicIcon />
        </button>
        <textarea
          rows={1}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={t(locale, "speakOrType")}
          aria-label={t(locale, "speakOrType")}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-[22px] border border-white/10 bg-[#1c1c1e] px-4 py-2.5 text-[16px] text-white outline-none"
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const url = URL.createObjectURL(file);
            onSend(fr ? "Photo jointe." : "Photo attached.", { kind: "image", url });
            onPhoto?.();
            event.target.value = "";
          }}
        />
        <button
          type="submit"
          className="flex h-11 shrink-0 items-center rounded-full bg-[#0a84ff] px-4 text-sm font-semibold text-white"
        >
          {t(locale, "send")}
        </button>
      </form>
    </div>
  );
}

function MicIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path d="M6 11a6 6 0 0 0 12 0" stroke="currentColor" strokeWidth="2" />
      <path d="M12 17v4" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
