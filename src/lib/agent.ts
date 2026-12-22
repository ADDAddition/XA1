import { botDisplayName, routeBot } from "./bots";
import { createId } from "./id";
import {
  DEFAULT_MACROS,
  detectAppStoreDownloadRequest,
  parseSlashCommand,
} from "./ios-actions";
import { detectLocaleFromText, resolveIosIntents } from "./ios-intents";
import { extractMediaPrompt, imageUrl, isMediaRequest, videoUrl } from "./media";
import { modelOfTheDay } from "./models";
import { createDeskSession, describeDesk, isRdpRequest } from "./rdp";
import { applyTablePatch, parseTableCommand, sheetToMarkdown } from "./tables";
import type { AgentResult, AgentTool, Bot, BotId, Locale, Macro, MessageMedia, Sheet } from "./types";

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
      kind: result.openUrl.startsWith("shortcuts://") ? "run_shortcut" : "open_app",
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

function isMultiStepOrAutomationPrompt(text: string): boolean {
  return /\b(wi-?fi|bluetooth|luminosit[eé]|brightness|volume|alarme|alarm|minuteur|timer|contr[oô]le vocal|voice control|routine|macro|habitude|habit|mode nuit|ne pas d[eé]ranger|dnd|focus|lampe torche|flashlight|mode avion|hotspot|vpn|homekit|sc[eè]ne maison|r[eé]ponds? au dernier|reply to last)\b/i.test(
    text,
  );
}

export function runLocalAgent(input: {
  text: string;
  bots: Bot[];
  activeBotId?: BotId;
  locale: Locale;
  sheets?: Sheet[];
  macros?: readonly Macro[];
  media?: MessageMedia;
}): AgentResult {
  const text = input.text.trim();
  const locale = localeOf(text, input.locale);
  const fr = locale === "fr";
  const model = modelOfTheDay().label;

  // Attached photo -> always analyze with real Vision AI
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

  // Slash commands (/web, /sms, /repondre, /rappel, /rdv, /note, /alarme, /timer, /wifi, /bluetooth, /luminosite, /volume, /app, /appstore, /maps, /habitude, /macro, /aide)
  const slash = parseSlashCommand(text, locale, input.macros ?? DEFAULT_MACROS);
  if (slash) {
    if (slash.kind === "web") {
      return {
        reply: fr ? "Recherche web en cours…" : "Searching the web…",
        botId: "research",
        model,
        needsAi: true,
        forceWeb: true,
        job: { bot: botDisplayName(botById(input.bots, "research"), locale), botId: "research", task: slash.query, status: "working" },
      };
    }
    if (slash.kind === "help" || slash.kind === "macro_list") {
      return { reply: slash.reply, botId: "chef", model: "XA1 Commands" };
    }
    if (slash.kind === "habit") {
      return {
        reply: slash.reply,
        botId: "chef",
        model: "XA1 Memory",
        memory: slash.habit,
        actions: slash.actions,
      };
    }
    if (slash.kind === "macro_run") {
      return {
        reply: slash.reply,
        botId: "iphone",
        model: "Sandbox XA1 v2",
        actions: slash.macro.steps,
      };
    }
    return {
      reply: slash.reply,
      botId: "iphone",
      model: "Sandbox XA1 v2",
      actions: slash.actions,
    };
  }

  // Natural language "va télécharger <app>" -> App Store + Voice Control sequence
  const downloadApp = detectAppStoreDownloadRequest(text);
  if (downloadApp && !isMultiStepOrAutomationPrompt(text)) {
    return {
      reply: fr
        ? `Séquence prête pour télécharger « ${downloadApp} » sur l’App Store avec Contrôle vocal (tu confirmes seulement Face ID si iOS le demande).`
        : `Sequence ready to download “${downloadApp}” on the App Store with Voice Control (you only confirm Face ID if iOS asks).`,
      botId: "iphone",
      model: "Sandbox XA1 v2",
      actions: [
        { action: "appstore_search", params: { term: downloadApp } },
        { action: "wait", params: { seconds: 2 } },
        { action: "voice_control", params: { state: "on" } },
        { action: "speak", params: { text: fr ? "Taper Obtenir" : "Tap Get" } },
        { action: "wait", params: { seconds: 3 } },
        { action: "voice_control", params: { state: "off" } },
      ],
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
        reply: fr ? `Cellule mise à jour dans ${next.name}.` : `Updated a cell in ${next.name}.`,
        botId: "writer",
        model,
        sheet: next,
        sheetPatch: { sheetId: next.id, patch: table.patch },
        job: { bot: botDisplayName(bot, locale), botId: "writer", task: text, status: "done" },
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
      job: { bot: botDisplayName(bot, locale), botId: "writer", task: text, status: "done" },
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
      job: { bot: botDisplayName(bot, locale), botId: "writer", task: text, status: "done" },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  // Only fire direct iOS intent when it's NOT a multi-step programmable routine
  if (!isMultiStepOrAutomationPrompt(text)) {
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
  }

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

  // Default: send to real AI agent (/api/agent) — supports web search, multi-step ACTIONS_JSON, habits, files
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
