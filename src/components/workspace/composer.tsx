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

function readImageAsDataUrl(file: File, maxDim = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const rawUrl = String(reader.result ?? "");
      if (!rawUrl.startsWith("data:image/")) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round((img.width || 1) * scale));
        const height = Math.max(1, Math.round((img.height || 1) * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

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
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [transcribing, setTranscribing] = useState(false);
  const fr = locale === "fr";

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const next = text.trim();
    if (!next) return;
    onSend(next);
    setText("");
  }

  async function voice() {
    if (listening && recorderRef.current) {
      recorderRef.current.stop();
      setListening(false);
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = locale === "fr" ? "fr-CA" : "en-US";
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const spoken = event.results[0]?.[0]?.transcript ?? "";
        setText((prev) => (prev ? prev + " " + spoken : spoken));
        setListening(false);
      };
      recognition.onend = () => setListening(false);
      setListening(true);
      recognition.start();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        setTranscribing(true);
        try {
          const res = await fetch("/api/transcribe", { method: "POST", headers: { "content-type": blob.type || "audio/webm" }, body: blob });
          const data = (await res.json().catch(() => ({}))) as { text?: string };
          if (data.text) setText((prev) => (prev ? prev + " " + data.text : data.text!));
        } finally {
          setTranscribing(false);
          recorderRef.current = null;
        }
      };
      recorderRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  }

  return (
    <div className="shrink-0 border-t border-white/8 bg-black/88 backdrop-blur-2xl">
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
          onClick={() => void voice()}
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
          className="hidden"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            try {
              const dataUrl = await readImageAsDataUrl(file);
              const caption = text.trim() || (fr ? "Analyse cette photo." : "Analyze this photo.");
              onSend(caption, { kind: "image", url: dataUrl });
              setText("");
              onPhoto?.();
            } catch {
              // ignore unreadable file
            }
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
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </svg>
  );
}
