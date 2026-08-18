import { botDisplayName, routeBot } from "./bots";
import { detectLocaleFromText, resolveIosIntent } from "./ios-intents";
import { createDeskSession, describeDesk, isRdpRequest } from "./rdp";
import type { AgentResult, Bot, BotId, Locale } from "./types";

export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function localeOf(text: string, fallback: Locale): Locale {
  const detected = detectLocaleFromText(text);
  if (/[àâçéèêëîïôùûüÿœ]/.test(text) || /\b(ouvre|envoie|cherche|équipe)\b/i.test(text)) {
    return "fr";
  }
  if (/\b(the|please|draft|open|find|schedule)\b/i.test(text) && !/[àâçéèêëîïôùûüÿ]/.test(text)) {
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

export function runLocalAgent(input: {
  text: string;
  bots: Bot[];
  activeBotId?: BotId;
  locale: Locale;
}): AgentResult {
  const text = input.text.trim();
  const locale = localeOf(text, input.locale);
  const fr = locale === "fr";
  const botId = input.activeBotId ?? routeBot(text);
  const bot = botById(input.bots, botId);

  if (isRdpRequest(text)) {
    const desk = createDeskSession({ text, createdBy: "agent" });
    return {
      reply: describeDesk(desk, locale),
      botId: "chef",
      job: {
        bot: botDisplayName(botById(input.bots, "chef"), locale),
        botId: "chef",
        task: text,
        status: "done",
        result: desk.code,
      },
      desk,
    };
  }

  const intent = resolveIosIntent(text);

  if (intent) {
    return {
      reply: fr
        ? `${botDisplayName(bot, "fr")} ouvre ${intent.app}. Confirme le tap « Ouvrir » si iOS le demande.`
        : `${botDisplayName(bot, "en")} is opening ${intent.app}. Confirm Open if iOS asks.`,
      botId: bot.id === "comms" ? "comms" : "iphone",
      openUrl: intent.url,
      openLabel: fr ? `Ouvrir ${intent.app}` : `Open ${intent.app}`,
      job: {
        bot: botDisplayName(bot, locale),
        botId: bot.id === "comms" ? "comms" : "iphone",
        task: text,
        status: "done",
        result: intent.url,
      },
    };
  }

  if (bot.id === "comms") {
    const draft = fr
      ? `Brouillon prêt :\n\n« ${text.replace(/^(envoie|écrire|ecrire|sms|mail|message)\s*/i, "").trim() || text} »\n\nJe n’envoie rien sans ton OK.`
      : `Draft ready:\n\n“${text.replace(/^(send|text|email|write)\s*/i, "").trim() || text}”\n\nI will not send this until you approve.`;
    return {
      reply: draft,
      botId: "comms",
      job: {
        bot: botDisplayName(bot, locale),
        botId: "comms",
        task: text,
        ask: fr ? "Envoyer ce brouillon maintenant ?" : "Send this draft now?",
        status: "needs_you",
        result: draft,
      },
    };
  }

  if (bot.id === "research") {
    const query = encodeURIComponent(text);
    return {
      reply: fr
        ? `Brief de recherche lancé pour « ${text} ». J’ouvre les sources, puis je te rends 5 lignes actionnables.`
        : `Research brief started for “${text}”. I’ll open sources, then return 5 actionable lines.`,
      botId: "research",
      openUrl: `https://www.google.com/search?q=${query}`,
      openLabel: fr ? "Ouvrir les sources" : "Open sources",
      job: {
        bot: botDisplayName(bot, locale),
        botId: "research",
        task: text,
        status: "working",
      },
    };
  }

  if (bot.id === "writer") {
    return {
      reply: fr
        ? `Version 1, dans ta voix :\n\n${text}\n\nDis-moi le ton (plus court, plus chaud, plus pro) et je réécris.`
        : `Version 1, in your voice:\n\n${text}\n\nTell me the tone (shorter, warmer, more formal) and I’ll rewrite.`,
      botId: "writer",
      job: {
        bot: botDisplayName(bot, locale),
        botId: "writer",
        task: text,
        status: "done",
      },
    };
  }

  if (bot.id === "planner") {
    return {
      reply: fr
        ? `Plan du jour créé. Je peux ouvrir Calendrier et Rappels pour le poser sur l’iPhone.`
        : `Same-day plan created. I can open Calendar and Reminders to drop it on the iPhone.`,
      botId: "planner",
      openUrl: "calshow:",
      openLabel: fr ? "Ouvrir Calendrier" : "Open Calendar",
      job: {
        bot: botDisplayName(bot, locale),
        botId: "planner",
        task: text,
        status: "done",
      },
    };
  }

  if (bot.id === "money") {
    return {
      reply: fr
        ? `Note dépenses : j’ai classé ça comme une sortie à revoir. Ajoute le montant et je tiens le total de la semaine.`
        : `Money note: filed this as an outflow to review. Add the amount and I’ll keep the weekly total.`,
      botId: "money",
      memory: text,
      job: {
        bot: botDisplayName(bot, locale),
        botId: "money",
        task: text,
        status: "done",
      },
    };
  }

  if (bot.id === "sales") {
    return {
      reply: fr
        ? `Liste de revue : 1 compte prioritaire, 1 brouillon d’approche, 1 relance. Valide et Comms envoie.`
        : `Review list: 1 priority account, 1 outreach draft, 1 follow-up. Approve and Comms will send.`,
      botId: "sales",
      job: {
        bot: botDisplayName(bot, locale),
        botId: "sales",
        task: text,
        ask: fr ? "Passer le brouillon à Comms ?" : "Hand the draft to Comms?",
        status: "needs_you",
      },
    };
  }

  if (bot.id === "iphone") {
    return {
      reply: fr
        ? "Dis-moi l’app ou l’action : « itinéraire Louvre », « sms je suis là », « ouvre Notes »."
        : "Tell me the app or action: “directions to the Louvre”, “text I’m here”, “open Notes”.",
      botId: "iphone",
    };
  }

  const delegatedTo = routeBot(text);
  if (delegatedTo !== "chef") {
    const target = botById(input.bots, delegatedTo);
    return {
      reply: fr
        ? `Je passe ça à ${botDisplayName(target, "fr")}. Ils travaillent, je reviens seulement s’il te faut.`
        : `Handing this to ${botDisplayName(target, "en")}. They’ll work it and only ping you if needed.`,
      botId: "chef",
      delegatedTo,
      job: {
        bot: botDisplayName(target, locale),
        botId: delegatedTo,
        task: text,
        status: "working",
      },
    };
  }

  return {
    reply: fr
      ? "Équipe en marche. Donne une tâche concrète : un message, un itinéraire, une recherche, un plan."
      : "Team is on. Give a concrete job: a message, a route, research, or a plan.",
    botId: "chef",
    job: {
      bot: botDisplayName(bot, locale),
      botId: "chef",
      task: text,
      status: "working",
    },
  };
}
