"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import type { Locale, Message } from "@/lib/types";
import { formatRecordTime, pickRecorderMime, transcribeBlob } from "@/lib/voice";

type SendOptions = { voice?: boolean };

type ComposerProps = {
  locale: Locale;
  onSend: (text: string, media?: Message["media"], options?: SendOptions) => void;
  onPhoto?: () => void;
  onFile?: () => void;
  onSearch?: () => void;
  alwaysOn: boolean;
  onToggleLive: () => void;
};

type VoicePhase = "idle" | "recording" | "transcribing";

const MAX_RECORD_SECONDS = 120;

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

export function Composer({ locale, onSend, onPhoto, onFile, onSearch, alwaysOn, onToggleLive }: ComposerProps) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(28).fill(0.12));
  const [voiceError, setVoiceError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const cameraRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<number>(0);
  const startedAtRef = useRef(0);
  const cancelledRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const speechTextRef = useRef("");
  const usingSpeechRef = useRef(false);
  const fr = locale === "fr";

  // Auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  }, [text]);

  useEffect(() => () => cleanupAudio(), []);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const next = text.trim();
    if (!next) return;
    onSend(next);
    setText("");
  }

  function cleanupAudio() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = 0;
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setLevels(Array(28).fill(0.12));
  }

  function startMeter(stream: MediaStream) {
    startedAtRef.current = Date.now();
    setSeconds(0);
    timerRef.current = window.setInterval(() => {
      const s = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setSeconds(s);
      if (s >= MAX_RECORD_SECONDS) void finishRecording(true);
    }, 250);

    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) {
      // graceful fallback: gentle idle animation
      let tick = 0;
      const animate = () => {
        tick += 0.18;
        setLevels(Array.from({ length: 28 }, (_, i) => 0.18 + 0.22 * Math.abs(Math.sin(tick + i * 0.45))));
        rafRef.current = requestAnimationFrame(animate);
      };
      rafRef.current = requestAnimationFrame(animate);
      return;
    }
    try {
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        analyser.getByteFrequencyData(data);
        const bars = 28;
        const step = Math.max(1, Math.floor(data.length / bars));
        setLevels(
          Array.from({ length: bars }, (_, i) => {
            let sum = 0;
            for (let k = 0; k < step; k++) sum += data[i * step + k] || 0;
            const v = sum / step / 255;
            return Math.max(0.1, Math.min(1, v * 1.6));
          }),
        );
        rafRef.current = requestAnimationFrame(draw);
      };
      rafRef.current = requestAnimationFrame(draw);
    } catch {
      // analyser unavailable; keep static bars
    }
  }

  async function deliverTranscript(spoken: string) {
    const clean = spoken.trim();
    setPhase("idle");
    if (!clean) {
      setVoiceError(fr ? "Je n’ai rien entendu. Réessaie." : "I didn’t catch anything. Try again.");
      return;
    }
    // Direct send: the transcribed text goes to the same AI model as typed messages.
    onSend(clean, undefined, { voice: true });
  }

  async function startRecording() {
    setVoiceError("");
    setMenuOpen(false);
    cancelledRef.current = false;
    const canRecord = typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

    if (canRecord) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        if (cancelledRef.current) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        const mime = pickRecorderMime(
          typeof MediaRecorder.isTypeSupported === "function" ? (type) => MediaRecorder.isTypeSupported(type) : null,
        );
        const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        chunksRef.current = [];
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };
        rec.onstop = async () => {
          const type = rec.mimeType || mime || "audio/webm";
          const blob = new Blob(chunksRef.current, { type });
          cleanupAudio();
          recorderRef.current = null;
          if (cancelledRef.current) {
            setPhase("idle");
            return;
          }
          setPhase("transcribing");
          const result = await transcribeBlob(blob, locale);
          if (result.ok) {
            await deliverTranscript(result.text);
          } else {
            setPhase("idle");
            setVoiceError(
              result.error === "network"
                ? fr
                  ? "Connexion impossible. Réessaie."
                  : "Connection failed. Try again."
                : fr
                  ? "Je n’ai pas compris l’audio. Réessaie."
                  : "Couldn’t understand the audio. Try again.",
            );
          }
        };
        recorderRef.current = rec;
        usingSpeechRef.current = false;
        rec.start(250);
        setPhase("recording");
        startMeter(stream);
        return;
      } catch {
        cleanupAudio();
        // fall through to Web Speech if mic capture failed but recognition exists
      }
    }

    // Fallback: Web Speech API (no MediaRecorder available)
    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setVoiceError(fr ? "Le micro n’est pas disponible ici." : "Microphone is not available here.");
      return;
    }
    try {
      const recognition: any = new SpeechRecognitionCtor();
      recognition.lang = fr ? "fr-CA" : "en-US";
      recognition.interimResults = true;
      recognition.continuous = true;
      speechTextRef.current = "";
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let all = "";
        for (let i = 0; i < event.results.length; i++) all += event.results[i][0]?.transcript ?? "";
        speechTextRef.current = all;
      };
      recognition.onend = () => {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = 0;
        recognitionRef.current = null;
        if (cancelledRef.current) {
          setPhase("idle");
          return;
        }
        setPhase("transcribing");
        void deliverTranscript(speechTextRef.current);
      };
      recognitionRef.current = recognition;
      usingSpeechRef.current = true;
      recognition.start();
      setPhase("recording");
      startedAtRef.current = Date.now();
      setSeconds(0);
      timerRef.current = window.setInterval(() => {
        setSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }, 250);
      let tick = 0;
      const animate = () => {
        tick += 0.2;
        setLevels(Array.from({ length: 28 }, (_, i) => 0.16 + 0.3 * Math.abs(Math.sin(tick + i * 0.5))));
        rafRef.current = requestAnimationFrame(animate);
      };
      rafRef.current = requestAnimationFrame(animate);
    } catch {
      setPhase("idle");
      setVoiceError(fr ? "Le micro n’est pas disponible ici." : "Microphone is not available here.");
    }
  }

  async function finishRecording(send: boolean) {
    cancelledRef.current = !send;
    if (usingSpeechRef.current && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setPhase("idle");
      }
      return;
    }
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    } else {
      cleanupAudio();
      setPhase("idle");
    }
  }

  const hasText = text.trim().length > 0;

  return (
    <div className="shrink-0 px-3 pb-2 pt-1.5 sm:px-4">
      <div className="mx-auto w-full max-w-2xl">
        {voiceError ? (
          <div className="mb-1.5 flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#141418]/95 px-3 py-1.5 text-[12px] text-white/70">
            <span>{voiceError}</span>
            <button type="button" onClick={() => setVoiceError("")} className="text-white/45 hover:text-white" aria-label={fr ? "Fermer" : "Close"}>
              ×
            </button>
          </div>
        ) : null}

        {menuOpen && phase === "idle" ? (
          <div className="mb-2 flex flex-wrap gap-1.5 px-1">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                cameraRef.current?.click();
              }}
              className="rounded-full border border-white/10 bg-[#1c1c1e] px-3 py-1.5 text-[12px] text-white/80"
            >
              {fr ? "Photo" : "Photo"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onFile?.();
              }}
              className="rounded-full border border-white/10 bg-[#1c1c1e] px-3 py-1.5 text-[12px] text-white/80"
            >
              {fr ? "Fichier" : "File"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onSearch?.();
              }}
              className="rounded-full border border-white/10 bg-[#1c1c1e] px-3 py-1.5 text-[12px] text-white/80"
            >
              {fr ? "Chercher" : "Search"}
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleLive();
              }}
              aria-pressed={alwaysOn}
              className={`rounded-full border px-3 py-1.5 text-[12px] ${
                alwaysOn ? "border-[#30d158]/40 bg-[#30d158]/10 text-[#30d158]" : "border-white/10 bg-[#1c1c1e] text-white/80"
              }`}
            >
              {alwaysOn ? (fr ? "Agent actif" : "Agent on") : fr ? "Activer l’agent" : "Turn agent on"}
            </button>
          </div>
        ) : null}

        <div className="rounded-[26px] border border-white/[0.12] bg-[#141418]/95 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl">
          {phase === "recording" ? (
            <div className="flex h-[52px] items-center gap-2 px-2" role="status" aria-live="polite">
              <button
                type="button"
                onClick={() => void finishRecording(false)}
                aria-label={fr ? "Annuler l’enregistrement" : "Cancel recording"}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[18px] text-white/75 transition hover:bg-white/[0.12]"
              >
                ×
              </button>
              <span className="flex shrink-0 items-center gap-1.5 pl-1 text-[13px] tabular-nums text-white/85">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#ff453a]" aria-hidden="true" />
                {formatRecordTime(seconds)}
              </span>
              <div className="flex h-8 min-w-0 flex-1 items-center justify-center gap-[2px] overflow-hidden px-1" aria-hidden="true">
                {levels.map((lv, i) => (
                  <span
                    key={i}
                    className="w-[3px] shrink-0 rounded-full bg-white/70 transition-[height] duration-75"
                    style={{ height: Math.round(4 + lv * 24) + "px" }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => void finishRecording(true)}
                aria-label={fr ? "Envoyer le message vocal" : "Send voice message"}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition hover:bg-white/90"
              >
                <ArrowUpIcon />
              </button>
            </div>
          ) : phase === "transcribing" ? (
            <div className="flex h-[52px] items-center gap-2.5 px-4 text-[14px] text-white/70" role="status" aria-live="polite">
              <span className="h-2 w-2 animate-pulse rounded-full bg-white/70" aria-hidden="true" />
              <MicIcon small />
              {fr ? "Transcription…" : "Transcribing…"}
            </div>
          ) : (
            <form onSubmit={submit} className="flex items-end gap-1 px-1.5 py-1.5">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label={fr ? "Photo, fichier et options" : "Photo, file and options"}
                aria-expanded={menuOpen}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/65 transition hover:bg-white/[0.06] hover:text-white"
              >
                <PlusIcon open={menuOpen} />
              </button>
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                aria-label={fr ? "Photo ou caméra" : "Photo or camera"}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/65 transition hover:bg-white/[0.06] hover:text-white"
              >
                <CameraIcon />
              </button>
              <textarea
                ref={textareaRef}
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
                className="max-h-[140px] min-h-10 flex-1 resize-none bg-transparent px-1.5 py-2 text-[16px] leading-6 text-white placeholder:text-white/35 outline-none"
              />
              <button
                type="button"
                onClick={() => void startRecording()}
                aria-label={fr ? "Message vocal" : "Voice message"}
                title={fr ? "Message vocal" : "Voice message"}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/75 transition hover:bg-white/[0.06] hover:text-white"
              >
                <MicIcon />
              </button>
              <button
                type="submit"
                disabled={!hasText}
                aria-label={t(locale, "send")}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
                  hasText ? "bg-white text-black hover:bg-white/90" : "bg-white/[0.08] text-white/30"
                }`}
              >
                <ArrowUpIcon />
              </button>
            </form>
          )}
        </div>
      </div>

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
    </div>
  );
}

function MicIcon({ small }: { small?: boolean }) {
  const s = small ? 14 : 19;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11.5" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 18v3" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-2h5.4l1.2 2h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8Z" />
      <circle cx="12" cy="12.5" r="3.4" />
    </svg>
  );
}

function PlusIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      aria-hidden="true"
      className={`transition-transform ${open ? "rotate-45" : ""}`}
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function ArrowUpIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 19V5" />
      <path d="M6 11l6-6 6 6" />
    </svg>
  );
}
