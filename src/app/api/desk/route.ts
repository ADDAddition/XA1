import { NextResponse } from "next/server";

type SignalRole = "host" | "viewer";

type DeskRoom = {
  code: string;
  offer?: string;
  answer?: string;
  hostCandidates: string[];
  viewerCandidates: string[];
  updatedAt: number;
};

const rooms = new Map<string, DeskRoom>();

function getRoom(code: string): DeskRoom {
  const key = code.trim().toUpperCase();
  const existing = rooms.get(key);
  if (existing) return existing;
  const created: DeskRoom = {
    code: key,
    hostCandidates: [],
    viewerCandidates: [],
    updatedAt: Date.now(),
  };
  rooms.set(key, created);
  return created;
}

type DeskBody = {
  action?: string;
  code?: string;
  sdp?: string;
  candidate?: string;
  role?: SignalRole;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = String(url.searchParams.get("code") ?? "").toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "missing code" }, { status: 400 });
  }
  const room = rooms.get(code) ?? getRoom(code);
  return NextResponse.json({
    code: room.code,
    offer: room.offer ?? null,
    answer: room.answer ?? null,
    hostCandidates: room.hostCandidates,
    viewerCandidates: room.viewerCandidates,
  });
}

export async function POST(request: Request) {
  let body: DeskBody = {};
  try {
    body = (await request.json()) as DeskBody;
  } catch {
    body = {};
  }
  const code = String(body.code ?? "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "missing code" }, { status: 400 });
  }
  const room = getRoom(code);
  const action = body.action ?? "create";

  switch (action) {
    case "create":
      break;
    case "offer":
      room.offer = body.sdp;
      room.answer = undefined;
      room.hostCandidates = [];
      room.viewerCandidates = [];
      break;
    case "answer":
      room.answer = body.sdp;
      break;
    case "candidate":
      if (body.candidate && body.role === "host") {
        room.hostCandidates.push(body.candidate);
      } else if (body.candidate) {
        room.viewerCandidates.push(body.candidate);
      }
      break;
    case "reset":
      rooms.delete(code);
      return NextResponse.json({ ok: true, reset: true });
    default:
      return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }

  room.updatedAt = Date.now();
  rooms.set(code, room);
  return NextResponse.json({
    ok: true,
    code: room.code,
    offer: room.offer ?? null,
    answer: room.answer ?? null,
  });
}
