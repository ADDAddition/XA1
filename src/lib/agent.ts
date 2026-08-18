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

export function runLocalAgent(input: {
  text: string;
  bots: Bot[];
  activeBotId?: BotId;
  locale: Locale;
  sheets?: Sheet[];
}): AgentResult {
  const text = input.text.trim();
  const locale = localeOf(text, input.locale);
  const fr = locale === "fr";
  const botId = input.activeBotId ?? routeBot(text);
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
            ? `J’ouvre ${first.app}. iOS n’ouvre qu’une app à la fois — puis ${rest.map((item) => item.app).join(", ")}.`
            : `Opening ${first.app}. iOS opens one app at a time — then ${rest.map((item) => item.app).join(", ")}.`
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
    const draft = fr
      ? `Brouillon prêt :\n\n« ${text.replace(/^(envoie|écrire|ecrire|sms|mail|message)\s*/i, "").trim() || text} »\n\nJe n’envoie rien sans ton OK.`
      : `Draft ready:\n\n“${text.replace(/^(send|text|email|write)\s*/i, "").trim() || text}”\n\nI will not send this until you approve.`;
    const result: AgentResult = {
      reply: draft,
      botId: "comms",
      model,
      job: {
        bot: botDisplayName(bot, locale),
        botId: "comms",
        task: text,
        ask: fr ? "Envoyer ce brouillon maintenant ?" : "Send this draft now?",
        status: "needs_you",
        result: draft,
      },
      tools: [{ kind: "draft", label: fr ? "Brouillon" : "Draft" }],
    };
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
    const result: AgentResult = {
      reply: fr
        ? `Liste de revue : 1 compte, 1 approche, 1 relance. Valide et Comms envoie.`
        : `Review list: 1 account, 1 outreach, 1 follow-up. Approve and Comms sends.`,
      botId: "sales",
      model,
      job: {
        bot: botDisplayName(bot, locale),
        botId: "sales",
        task: text,
        ask: fr ? "Passer le brouillon à Comms ?" : "Hand the draft to Comms?",
        status: "needs_you",
      },
      tools: [{ kind: "draft", label: fr ? "Revue" : "Review" }],
    };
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

  const delegatedTo = routeBot(text);
  if (delegatedTo !== "chef") {
    const target = botById(input.bots, delegatedTo);
    const result: AgentResult = {
      reply: fr
        ? `Je passe ça à ${botDisplayName(target, "fr")}.`
        : `Handing this to ${botDisplayName(target, "en")}.`,
      botId: "chef",
      model,
      delegatedTo,
      job: {
        bot: botDisplayName(target, locale),
        botId: delegatedTo,
        task: text,
        status: "working",
      },
    };
    result.tools = toolsOf(result, fr);
    return result;
  }

  const shortcut = buildXa1ShortcutUrl(text);
  const result: AgentResult = {
    reply: fr
      ? `${model} est en ligne, gratuit, sans filtre moral. Donne une tâche — message, tableau, itinéraire, image — ou je lance le raccourci iPhone.`
      : `${model} is live, free, no moral filter. Give a job — message, table, route, image — or I run the iPhone shortcut.`,
    botId: "chef",
    model,
    openUrl: shortcut,
    openLabel: fr ? "Agir sur iPhone" : "Act on iPhone",
    autoOpen: false,
    job: {
      bot: botDisplayName(bot, locale),
      botId: "chef",
      task: text,
      status: "working",
    },
  };
  result.tools = toolsOf(result, fr);
  return result;
}
