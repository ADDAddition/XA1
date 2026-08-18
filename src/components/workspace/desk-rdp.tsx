"use client";

import { useEffect, useRef, useState } from "react";
import { CLOUDFLARE_STUN, createDeskSession } from "@/lib/rdp";
import { t } from "@/lib/i18n";
import { useWorkspace } from "@/lib/store";
import type { DeskSession } from "@/lib/types";

async function signal(body: Record<string, unknown>) {
  const response = await fetch("/api/desk", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return response.json() as Promise<{ ok?: boolean; code?: string }>;
}

function downloadRdp(desk: DeskSession) {
  const blob = new Blob([desk.rdp], { type: "application/x-rdp" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `xa1-${desk.code}.rdp`;
  link.click();
  URL.revokeObjectURL(url);
}

export function DeskRdp() {
  const { state, locale, addDesk } = useWorkspace();
  const [joinCode, setJoinCode] = useState("");
  const [status, setStatus] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);

  useEffect(() => {
    return () => {
      peerRef.current?.close();
    };
  }, []);

  async function createDesk() {
    const desk = createDeskSession({ createdBy: "user", kind: "mesh" });
    addDesk(desk);
    await signal({ action: "create", code: desk.code });
    setStatus(locale === "fr" ? `Code ${desk.code}` : `Code ${desk.code}`);
  }

  async function hostScreen(desk: DeskSession) {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: false,
    });
    const peer = new RTCPeerConnection({ iceServers: [{ urls: CLOUDFLARE_STUN }] });
    peerRef.current = peer;
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        void signal({
          action: "candidate",
          code: desk.code,
          role: "host",
          candidate: JSON.stringify(event.candidate),
        });
      }
    };
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await signal({ action: "offer", code: desk.code, sdp: offer.sdp });
    setStatus(locale === "fr" ? "Écran partagé · pair-à-pair" : "Screen shared · peer-to-peer");

    const timer = window.setInterval(async () => {
      const room = await fetch(`/api/desk?code=${desk.code}`).then((res) => res.json());
      if (room.answer && peer.signalingState !== "stable") {
        await peer.setRemoteDescription({ type: "answer", sdp: room.answer });
      }
      for (const raw of room.viewerCandidates ?? []) {
        await peer.addIceCandidate(JSON.parse(raw) as RTCIceCandidateInit);
      }
    }, 1500);
    window.setTimeout(() => window.clearInterval(timer), 120000);
  }

  async function joinDesk() {
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    const room = await fetch(`/api/desk?code=${code}`).then((res) => res.json());
    if (!room.offer) {
      setStatus(locale === "fr" ? "Pas encore d’hôte." : "No host yet.");
      return;
    }
    const peer = new RTCPeerConnection({ iceServers: [{ urls: CLOUDFLARE_STUN }] });
    peerRef.current = peer;
    peer.ontrack = (event) => {
      if (videoRef.current) {
        videoRef.current.srcObject = event.streams[0];
      }
    };
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        void signal({
          action: "candidate",
          code,
          role: "viewer",
          candidate: JSON.stringify(event.candidate),
        });
      }
    };
    await peer.setRemoteDescription({ type: "offer", sdp: room.offer });
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    await signal({ action: "answer", code, sdp: answer.sdp });
    setStatus(locale === "fr" ? `Connecté à ${code}` : `Connected to ${code}`);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-white/10 bg-[#1c1c1e] p-4">
        <div className="text-xs uppercase tracking-wide text-[#30d158]">
          {locale === "fr" ? "RDP décentralisé · gratuit" : "Decentralized RDP · free"}
        </div>
        <p className="mt-2 text-sm text-white/60">
          {locale === "fr"
            ? "Pas de VPS. L’agent et toi utilisez ton PC, un mesh WebRTC, ou un tunnel Cloudflare gratuit."
            : "No VPS. You and the agent use your PC, a WebRTC mesh, or a free Cloudflare tunnel."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void createDesk()}
            className="h-10 rounded-full bg-white px-4 text-sm font-semibold text-black"
          >
            {locale === "fr" ? "Créer un bureau" : "Create a desk"}
          </button>
          <input
            value={joinCode}
            onChange={(event) => setJoinCode(event.target.value)}
            aria-label={locale === "fr" ? "Code bureau" : "Desk code"}
            className="h-10 w-28 rounded-full border border-white/10 bg-black px-3 text-sm"
          />
          <button
            type="button"
            onClick={() => void joinDesk()}
            className="h-10 rounded-full border border-white/15 px-4 text-sm"
          >
            {t(locale, "joinDesk")}
          </button>
        </div>
        {status ? <p className="mt-3 text-xs text-white/45">{status}</p> : null}
      </div>

      {state.desks.map((desk) => (
        <div key={desk.id} className="rounded-3xl bg-[#1c1c1e] p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-semibold tracking-[0.2em]">{desk.code}</div>
              <div className="text-xs text-white/40">
                {desk.address}:{desk.port} · {desk.kind}
              </div>
            </div>
            <button
              type="button"
              onClick={() => downloadRdp(desk)}
              className="h-9 rounded-full bg-white px-3 text-xs font-semibold text-black"
            >
              {t(locale, "downloadRdp")}
            </button>
          </div>
          <pre className="mt-3 overflow-auto rounded-2xl bg-black p-3 text-[11px] text-white/50">
            {desk.tunnelCommand}
          </pre>
          <button
            type="button"
            onClick={() => void hostScreen(desk)}
            className="mt-3 h-10 w-full rounded-2xl border border-white/15 text-sm"
          >
            {t(locale, "hostScreen")}
          </button>
        </div>
      ))}

      <video ref={videoRef} autoPlay playsInline className="w-full rounded-3xl bg-black" />
    </div>
  );
}
