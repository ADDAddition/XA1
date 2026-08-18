import { createId } from "./agent";
import type { DeskKind, DeskSession, Locale } from "./types";

export const DEFAULT_RDP_PORT = 3389;
export const CLOUDFLARE_STUN = "stun:stun.cloudflare.com:3478";

const RDP_TRIGGER =
  /\b(rdp|remote desktop|bureau distant|cloudflared|trycloudflare|mesh desk|ordinateur distant|ordi distant|crée(r)? un (rdp|bureau)|create (an? )?(rdp|desk|desktop))\b/i;

export function isRdpRequest(text: string): boolean {
  return RDP_TRIGGER.test(text);
}

export function makeDeskCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    bytes.forEach((_, index) => {
      bytes[index] = Math.floor(Math.random() * 256);
    });
  }
  for (const byte of bytes) {
    code += alphabet[byte % alphabet.length];
  }
  return code;
}

export function parseDeskRequest(text: string): {
  address: string;
  port: number;
  username: string;
} {
  const hostMatch = text.match(/\b(?:host|ip|pc|adresse|address)\s*[:=]?\s*([\w.-]+)/i);
  const ipMatch = text.match(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/);
  const portMatch = text.match(/\bport\s*[:=]?\s*(\d{2,5})\b/i);
  const userMatch = text.match(/\b(?:user|username|utilisateur)\s*[:=]?\s*([\w.-]+)/i);
  return {
    address: hostMatch?.[1] || ipMatch?.[1] || "127.0.0.1",
    port: portMatch ? Number(portMatch[1]) : DEFAULT_RDP_PORT,
    username: userMatch?.[1] || "",
  };
}

export function buildRdpFile(input: {
  address: string;
  port: number;
  username?: string;
}): string {
  const lines = [
    "screen mode id:i:2",
    "use multimon:i:0",
    "desktopwidth:i:1920",
    "desktopheight:i:1080",
    "session bpp:i:32",
    "compression:i:1",
    "keyboardhook:i:2",
    "audiomode:i:0",
    "redirectclipboard:i:1",
    "redirectprinters:i:0",
    "displayconnectionbar:i:1",
    "prompt for credentials:i:1",
    "authentication level:i:2",
    `full address:s:${input.address}:${input.port}`,
  ];
  if (input.username) {
    lines.push(`username:s:${input.username}`);
  }
  return `${lines.join("\r\n")}\r\n`;
}

export function buildTunnelCommand(port = 6080): string {
  return `cloudflared tunnel --url http://127.0.0.1:${port}`;
}

export function createDeskSession(input?: {
  text?: string;
  kind?: DeskKind;
  createdBy?: DeskSession["createdBy"];
}): DeskSession {
  const parsed = parseDeskRequest(input?.text ?? "");
  const kind = input?.kind ?? (parsed.address === "127.0.0.1" ? "mesh" : "rdp");
  const code = makeDeskCode();
  return {
    id: createId("desk"),
    code,
    kind,
    address: parsed.address,
    port: parsed.port,
    username: parsed.username,
    rdp: buildRdpFile(parsed),
    tunnelCommand: buildTunnelCommand(),
    createdBy: input?.createdBy ?? "user",
    createdAt: Date.now(),
  };
}

export function describeDesk(desk: DeskSession, locale: Locale): string {
  if (locale === "fr") {
    return [
      `Bureau ${desk.code} créé. Gratuit, pair-à-pair, sans VPS.`,
      `1. Mesh : ouvre l’onglet Bureau, héberge l’écran, partage le code ${desk.code}.`,
      `2. RDP local : fichier .rdp vers ${desk.address}:${desk.port} (ton PC, pas un cloud payant).`,
      `3. Tunnel Cloudflare gratuit : ${desk.tunnelCommand}`,
      `L’agent et toi utilisez le même code. Aucun serveur de bureau n’est facturé.`,
    ].join("\n");
  }
  return [
    `Desk ${desk.code} is up. Free, peer-to-peer, no paid VPS.`,
    `1. Mesh: open Desk, host your screen, share code ${desk.code}.`,
    `2. Local RDP: .rdp file to ${desk.address}:${desk.port} (your PC, not a rented cloud box).`,
    `3. Free Cloudflare tunnel: ${desk.tunnelCommand}`,
    `You and the agent use the same code. Nobody bills a desktop server.`,
  ].join("\n");
}
