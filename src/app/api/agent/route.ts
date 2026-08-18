import { NextResponse } from "next/server";
import { runLocalAgent } from "@/lib/agent";
import { createDefaultBots, isBotId } from "@/lib/bots";
import { XA1_AGENT_API } from "@/lib/constants";
import type { BotId, Locale } from "@/lib/types";

type AgentRequest = {
  prompt?: string;
  botId?: string;
  locale?: Locale;
};

export async function POST(request: Request) {
  let body: AgentRequest = {};
  try {
    body = (await request.json()) as AgentRequest;
  } catch {
    body = {};
  }

  const prompt = String(body.prompt ?? "").trim();
  if (!prompt) {
    return NextResponse.json({ error: "missing prompt" }, { status: 400 });
  }

  const locale: Locale = body.locale === "fr" ? "fr" : "en";
  const botId: BotId | undefined = body.botId && isBotId(body.botId) ? body.botId : undefined;
  const local = runLocalAgent({
    text: prompt,
    bots: createDefaultBots(),
    activeBotId: botId,
    locale,
  });

  const remoteUrl = process.env.XA1_AGENT_API ?? XA1_AGENT_API;
  try {
    const remote = await fetch(remoteUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mode: "auto",
        prompt,
        client: "ios",
        token: "",
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (remote.ok) {
      const data = (await remote.json()) as { response?: string; open?: string };
      const reply = String(data.response ?? "").trim();
      if (reply) {
        return NextResponse.json({
          reply,
          open: data.open ?? local.openUrl,
          botId: local.botId,
          local: false,
        });
      }
    }
  } catch {
    // Local agent is the product. Remote is optional.
  }

  return NextResponse.json({
    reply: local.reply,
    open: local.openUrl,
    botId: local.botId,
    local: true,
  });
}
