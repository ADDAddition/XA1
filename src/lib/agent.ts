import { botDisplayName, routeBot } from "./bots";
import { createId } from "./id";
import { detectLocaleFromText, resolveIosIntents } from "./ios-intents";
import { extractMediaPrompt, imageUrl, isMediaRequest, videoUrl } from "./media";
import { modelOfTheDay } from "./models";
import { createDeskSession, describeDesk, isRdpRequest } from "./rdp";
import { applyTablePatch, parseTableCommand, sheetToMarkdown } from "./tables";
import type { AgentResult, AgentTool, Bot, BotId, Locale, MessageMedia, Sheet } from "./types";

export { createId } from "./id";

function localeOf(text: string, fallback: Locale): Locale {
  const detected = detectLocaleFromText(text);
  if (/[àâçéèêëîïôùûüÿœ]/.test(text) || /\b(ouvre|envoie|cherche|équipe|tableau)\b/i.test(text)) {
    return "fr";
  }
  if (/\b(the|please|draft|open|find|schedule|table)\b/i.test(text) && !/[àâçéèêëîïôùûüÿœ]/.test(text)) {
    return "en";
  }
  return detected === "fr" ? "fr" : fallback;
}

function botById(bots: Bot[], id: BotId): Bot {
  const found = bots.find((bot) => bot.id === id);
  if (found) return found;
  const chef = bots.find((bot) => bot.id === "chef");
  if (chef) return chef;
  return bots[0];
}

function toolsOf(result: AgentResult, fr: boolean): AgentTool[] {
  const tools: AgentTool[] = result.tools ? [...result.tools] : [];
  if (result.openUrl) {
    tools.push({
      kind: result.openUrl.startsWith("shortcuts://run-shortcut") ? "run_shortcut" : "open_app",
      label: result.openLabel ?? (fr ? "Ouvrir" : "Open"),
      url: result.openUrl,
      auto: result.autoOpen !== false,
    });
  }
  if (result.sheet) {
    tools.push({
      kind: "edit_table",
      label: fr ? `Tableau ${result.sheet.name}` : `Sheet ${result.sheet.name}`,
      sheetId: result.sheet.id,
    });
  }
  if (result.desk) {
    tools.push({
      kind: "create_desk",
      label: fr ? `Bureau ${result.desk.code}` : `Desk ${result.desk.code}`,
    });
  }
  if (result.file) {
    tools.push({ kind: "write_file", label: result.file.name });
  }
  if (result.queued?.length) {
    tools.push(...result.queued);
  }
  return tools;
}

function leadReply(bots: Bot[], specialistId: BotId, reply: string, locale: Locale): string {
  const chef = botById(bots, "chef");
  const specialist = botById(bots, specialistId);
  return locale === "fr"
    ? `${botDisplayName(chef, "fr")} mène. ${botDisplayName(specialist, "fr")} agit.\n\n${reply}`
    : `${botDisplayName(chef, "en")} leads. ${botDisplayName(specialist, "en")} acts.\n\n${reply}`;
}

function commsLaunch(text: string): { url: string; app: string } {
  const encoded = encodeURIComponent(
    text.replace(/^(envoie|écrire|ecrire|sms|mail|e-?mail|courriel|message|text|send|email)\s*/i, "").trim() ||
      text,
  );
  if (/\b(mail|e-?mail|courriel)\b/i.test(text)) {
    const match = text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i);
    return { url: `mailto:${match ? match[0] : ""}?body=${encoded}`, app: "Mail" };
  }
  return { url: `sms:&body=${encoded}`, app: "Messages" };
}

export function runLocalAgent(input: {
  text: string;
  bots: Bot[];
  activeBotId?: BotId;
  locale: Locale;
  sheets?: Sheet[];
  media?: MessageMedia;
}): AgentResult {
  const text = input.text.trim();
  const locale = localeOf(text, input.locale);
  const fr = locale === "fr";
  const model = modelOfTheDay().label;

  // Attached photo -> always analyze with real Vision AI, never generate an image or launch iOS shortcuts
  if (input.media?.kind === "image") {
    const botId = input.activeBotId ?? "chef";
    const bot = botById(input.bots, botId);
    return {
      reply: fr ? "Analyse de la photo en cours…" : "Analyzing your photo…",
      botId,
      model,
      needsAi: true,
      job: {
        bot: botDisplayName(bot, locale),
        botId,
        task: text || (fr ? "Analyse d’image" : "Image analysis"),
        status: "working",
      },
    };
  }

  const routed = routeBot(text);
  const botId = input.activeBotId ?? routed;
  const bot = botById(input.bots, botId);

  if (isRdpRequest(text)) {
    const desk = createDeskSession({ text, createdBy: "agent" });
    const result: AgentResult = {
      reply: describeDesk(desk, locale),
      botId: "chef",
      model,
      desk,
      job: {
        bot: botDisplayName(botById(input.bots, "chef"), locale),
        botId: "chef",
        task: text,
        status: "done",
        result: desk.code,
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  const table = parseTableCommand(text, locale, input.sheets);
  if (table) {
    if (table.patch && input.sheets?.length) {
      const current = input.sheets.find((sheet) => sheet.id === table.sheet.id) ?? table.sheet;
      const next = applyTablePatch(current, table.patch);
      const result: AgentResult = {
        reply: fr
          ? `Cellule mise à jour dans ${next.name}.`
          : `Updated a cell in ${next.name}.`,
        botId: "writer",
        model,
        sheet: next,
        sheetPatch: { sheetId: next.id, patch: table.patch },
        job: {
          bot: botDisplayName(bot, locale),
          botId: "writer",
          task: text,
          status: "done",
        },
      };
      result.tools = toolsOf(result, fr);
      return result;
    }
    const result: AgentResult = {
      reply: fr
        ? `Tableau « ${table.sheet.name} » créé. Édite-le comme sur iPhone, ou dis-moi « A1 = 40 ».`
        : `Sheet “${table.sheet.name}” is up. Edit it like on iPhone, or say “A1 = 40”.`,
      botId: "writer",
      model,
      sheet: table.sheet,
      file: {
        name: `${table.sheet.name.replace(/\s+/g, "-").toLowerCase()}.md`,
        body: sheetToMarkdown(table.sheet),
        at: Date.now(),
      },
      job: {
        bot: botDisplayName(bot, locale),
        botId: "writer",
        task: text,
        status: "done",
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  const mediaKind = isMediaRequest(text);
  if (mediaKind) {
    const prompt = extractMediaPrompt(text) || text;
    const result: AgentResult = {
      reply: fr
        ? mediaKind === "video"
          ? `Clip généré pour « ${prompt} ».`
          : `Image générée pour « ${prompt} ».`
        : mediaKind === "video"
          ? `Clip generated for “${prompt}”.`
          : `Image generated for “${prompt}”.`,
      botId: "writer",
      model: "Flux 1 Schnell",
      media: {
        kind: mediaKind,
        url: mediaKind === "video" ? videoUrl(prompt) : imageUrl(prompt),
      },
      job: {
        bot: botDisplayName(bot, locale),
        botId: "writer",
        task: text,
        status: "done",
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  const intents = resolveIosIntents(text);
  if (intents.length > 0) {
    const first = intents[0];
    const rest = intents.slice(1);
    const targetBotId: BotId = bot.id === "comms" ? "comms" : "iphone";
    const baseReply =
      rest.length > 0
        ? fr
          ? `J’ouvre ${first.app}. Au retour, l’équipe ouvre ${rest.map((item) => item.app).join(", ")}.`
          : `Opening ${first.app}. When you come back, the team opens ${rest.map((item) => item.app).join(", ")}.`
        : fr
          ? `${botDisplayName(botById(input.bots, targetBotId), "fr")} ouvre ${first.app} maintenant.`
          : `${botDisplayName(botById(input.bots, targetBotId), "en")} is opening ${first.app} now.`;

    const result: AgentResult = {
      reply: !input.activeBotId ? leadReply(input.bots, targetBotId, baseReply, locale) : baseReply,
      botId: targetBotId,
      delegatedTo: !input.activeBotId ? targetBotId : undefined,
      model,
      openUrl: first.url,
      openLabel: fr ? `Ouvrir ${first.app}` : `Open ${first.app}`,
      autoOpen: true,
      queued: rest.map((item) => ({
        kind: "open_app" as const,
        label: fr ? `Puis ${item.app}` : `Then ${item.app}`,
        url: item.url,
        auto: true,
      })),
      job: {
        bot: botDisplayName(botById(input.bots, targetBotId), locale),
        botId: targetBotId,
        task: text,
        status: "done",
        result: first.url,
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  // Explicit Comms direct action when user explicitly says email/sms in Comms tab
  if (input.activeBotId === "comms" && /^(email|e-?mail|mail|courriel|sms|text|envoie|send)\b/i.test(text)) {
    const launch = commsLaunch(text);
    const result: AgentResult = {
      reply: fr
        ? `Comms ouvre ${launch.app} avec le brouillon. C’est iOS qui envoie — pas XA1.`
        : `Comms is opening ${launch.app} with the draft. iOS sends it — not XA1.`,
      botId: "comms",
      model,
      openUrl: launch.url,
      openLabel: fr ? `Relancer ${launch.app}` : `Retry ${launch.app}`,
      autoOpen: true,
      job: {
        bot: botDisplayName(bot, locale),
        botId: "comms",
        task: text,
        status: "working",
        result: launch.url,
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  // Default: send to real AI agent (/api/agent) — never fall back to broken shortcuts://
  return {
    reply: fr ? "Réflexion…" : "Thinking…",
    botId,
    delegatedTo: (!input.activeBotId || input.activeBotId === "chef") && routed !== "chef" ? routed : undefined,
    model,
    needsAi: true,
    job: {
      bot: botDisplayName(bot, locale),
      botId,
      task: text,
      status: "working",
    },
  };
}
