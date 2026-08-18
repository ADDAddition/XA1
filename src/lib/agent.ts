import { botDisplayName, routeBot } from "./bots";
import { createId } from "./id";
import { detectLocaleFromText, resolveIosIntents, buildXa1ShortcutUrl } from "./ios-intents";
import { extractMediaPrompt, imageUrl, isMediaRequest, videoUrl } from "./media";
import { modelOfTheDay } from "./models";
import { createDeskSession, describeDesk, isRdpRequest } from "./rdp";
import { applyTablePatch, parseTableCommand, sheetToMarkdown } from "./tables";
import type { AgentResult, AgentTool, Bot, BotId, Locale, Sheet } from "./types";

export { createId } from "./id";

function localeOf(text: string, fallback: Locale): Locale {
  const detected = detectLocaleFromText(text);
  if (/[àâçéèêëîïôùûüÿœ]/.test(text) || /\b(ouvre|envoie|cherche|équipe|tableau)\b/i.test(text)) {
    return "fr";
  }
  if (/\b(the|please|draft|open|find|schedule|table)\b/i.test(text) && !/[àâçéèêëîïôùûüÿ]/.test(text)) {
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
}): AgentResult {
  const text = input.text.trim();
  const locale = localeOf(text, input.locale);
  const routed = routeBot(text);
  if (!input.activeBotId && routed !== "chef") {
    const result = runLocalAgent({ ...input, activeBotId: routed });
    return {
      ...result,
      delegatedTo: routed,
      reply: leadReply(input.bots, routed, result.reply, locale),
    };
  }
  const fr = locale === "fr";
  const botId = input.activeBotId ?? routed;
  const bot = botById(input.bots, botId);
  const model = modelOfTheDay().label;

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
      model,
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
    const result: AgentResult = {
      reply:
        rest.length > 0
          ? fr
            ? `J’ouvre ${first.app}. Au retour, l’équipe ouvre ${rest.map((item) => item.app).join(", ")}.`
            : `Opening ${first.app}. When you come back, the team opens ${rest.map((item) => item.app).join(", ")}.`
          : fr
            ? `${botDisplayName(bot, "fr")} ouvre ${first.app} maintenant.`
            : `${botDisplayName(bot, "en")} is opening ${first.app} now.`,
      botId: bot.id === "comms" ? "comms" : "iphone",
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
        bot: botDisplayName(bot, locale),
        botId: bot.id === "comms" ? "comms" : "iphone",
        task: text,
        status: "done",
        result: first.url,
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  if (bot.id === "comms") {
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

  if (bot.id === "research") {
    const query = encodeURIComponent(text);
    const result: AgentResult = {
      reply: fr
        ? `Brief lancé pour « ${text} ». J’ouvre les sources.`
        : `Brief started for “${text}”. Opening sources.`,
      botId: "research",
      model,
      openUrl: `https://www.google.com/search?q=${query}`,
      openLabel: fr ? "Ouvrir les sources" : "Open sources",
      autoOpen: true,
      job: {
        bot: botDisplayName(bot, locale),
        botId: "research",
        task: text,
        status: "working",
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  if (bot.id === "writer") {
    const result: AgentResult = {
      reply: fr
        ? `Version 1 :\n\n${text}\n\nDis le ton (plus court, plus chaud, plus cru) et je réécris.`
        : `Version 1:\n\n${text}\n\nGive a tone (shorter, warmer, rawer) and I’ll rewrite.`,
      botId: "writer",
      model,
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

  if (bot.id === "planner") {
    const result: AgentResult = {
      reply: fr
        ? `Plan du jour posé. J’ouvre Calendrier.`
        : `Same-day plan set. Opening Calendar.`,
      botId: "planner",
      model,
      openUrl: "calshow:",
      openLabel: fr ? "Ouvrir Calendrier" : "Open Calendar",
      autoOpen: true,
      job: {
        bot: botDisplayName(bot, locale),
        botId: "planner",
        task: text,
        status: "done",
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  if (bot.id === "money") {
    const result: AgentResult = {
      reply: fr
        ? `Classé comme sortie. Ajoute le montant, je tiens la semaine. Tu peux aussi dire « tableau dépenses ».`
        : `Filed as an outflow. Add the amount and I’ll keep the week. You can also say “expense table”.`,
      botId: "money",
      model,
      memory: text,
      job: {
        bot: botDisplayName(bot, locale),
        botId: "money",
        task: text,
        status: "done",
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  if (bot.id === "sales") {
    const launch = commsLaunch(text);
    const result: AgentResult = {
      reply: fr
        ? `Ventes rédige l’approche et ouvre ${launch.app}. Comms mène l’envoi.`
        : `Sales drafted outreach and is opening ${launch.app}. Comms leads the send.`,
      botId: "sales",
      model,
      openUrl: launch.url,
      openLabel: fr ? `Relancer ${launch.app}` : `Retry ${launch.app}`,
      autoOpen: true,
      delegatedTo: "comms",
      job: {
        bot: botDisplayName(bot, locale),
        botId: "sales",
        task: text,
        status: "working",
        result: launch.url,
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  if (bot.id === "iphone") {
    const shortcut = buildXa1ShortcutUrl(text);
    const result: AgentResult = {
      reply: fr
        ? "Je lance le raccourci XA1 sur cet iPhone."
        : "Running the XA1 shortcut on this iPhone.",
      botId: "iphone",
      model,
      openUrl: shortcut,
      openLabel: fr ? "Lancer XA1" : "Run XA1",
      autoOpen: true,
      job: {
        bot: botDisplayName(bot, locale),
        botId: "iphone",
        task: text,
        status: "working",
        result: shortcut,
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  if (input.activeBotId === "chef") {
    const delegatedTo = routeBot(text);
    if (delegatedTo !== "chef") {
      const specialist = runLocalAgent({ ...input, activeBotId: delegatedTo });
      return {
        ...specialist,
        delegatedTo,
        reply: leadReply(input.bots, delegatedTo, specialist.reply, locale),
      };
    }
  }

  const greeting = /^(salut|hey|hello|hi|bonjour|coucou)\b/i.test(text) && text.length < 24;
  if (greeting) {
    const result: AgentResult = {
      reply: fr
        ? "L’équipe est prête. Dis l’action — sms, itinéraire, tableau — on l’ouvre."
        : "The team is ready. Name the action — text, directions, table — we open it.",
      botId: "chef",
      model,
      job: {
        bot: botDisplayName(bot, locale),
        botId: "chef",
        task: text,
        status: "done",
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  const shortcut = buildXa1ShortcutUrl(text);
  const result: AgentResult = {
    reply: fr
      ? `Chef lance le raccourci XA1 pour « ${text} ».`
      : `Chief is running the XA1 shortcut for “${text}”.`,
    botId: "chef",
    model,
    openUrl: shortcut,
    openLabel: fr ? "Relancer XA1" : "Retry XA1",
    autoOpen: true,
    job: {
      bot: botDisplayName(bot, locale),
      botId: "chef",
      task: text,
      status: "working",
      result: shortcut,
    },
  };
  result.tools = toolsOf(result, fr);
  return result;
}
