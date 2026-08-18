import type { Bot, BotId } from "./types";

type BotSeed = Omit<Bot, "last" | "lastAt" | "log">;

export const BOT_CATALOG: readonly BotSeed[] = [
  {
    id: "chef",
    name: "Chief",
    nameFr: "Chef",
    job: "Leads the team. Hands work off and the specialist acts — you don’t tap.",
    jobFr: "Mène l’équipe. Passe le job, le spécialiste agit — tu ne tapotes pas.",
    accent: "#0A84FF",
  },
  {
    id: "iphone",
    name: "iPhone",
    nameFr: "iPhone",
    job: "Opens Maps, Messages, Mail, Safari and the rest of your iPhone from one sentence.",
    jobFr: "Ouvre Plans, Messages, Mail, Safari et le reste de l’iPhone à partir d’une phrase.",
    accent: "#64D2FF",
  },
  {
    id: "comms",
    name: "Comms",
    nameFr: "Comms",
    job: "Opens Messages or Mail with the draft. iOS is what actually sends.",
    jobFr: "Ouvre Messages ou Mail avec le brouillon. C’est iOS qui envoie.",
    accent: "#30D158",
  },
  {
    id: "research",
    name: "Research",
    nameFr: "Recherche",
    job: "Looks things up, cites sources, and returns a short brief you can act on.",
    jobFr: "Cherche, cite les sources, et rend un brief court que tu peux utiliser.",
    accent: "#BF5AF2",
  },
  {
    id: "writer",
    name: "Writer",
    nameFr: "Rédac",
    job: "Writes posts, notes, scripts and replies that sound like you.",
    jobFr: "Écrit posts, notes, scripts et réponses qui sonnent comme toi.",
    accent: "#FF9F0A",
  },
  {
    id: "planner",
    name: "Planner",
    nameFr: "Agenda",
    job: "Turns a sentence into calendar blocks, reminders and a same-day plan.",
    jobFr: "Transforme une phrase en blocs calendrier, rappels et plan du jour.",
    accent: "#FF453A",
  },
  {
    id: "money",
    name: "Money",
    nameFr: "Dépenses",
    job: "Classifies expenses, flags outliers, and drafts a weekly money note.",
    jobFr: "Classe les dépenses, signale les écarts, rédige la note argent de la semaine.",
    accent: "#AC8E68",
  },
  {
    id: "sales",
    name: "Sales",
    nameFr: "Ventes",
    job: "Drafts outreach and opens Messages so Comms can send it.",
    jobFr: "Rédige l’approche et ouvre Messages pour que Comms l’envoie.",
    accent: "#FF375F",
  },
] as const;

export function createDefaultBots(): Bot[] {
  return BOT_CATALOG.map((bot) => ({
    ...bot,
    last: "",
    lastAt: 0,
    log: [],
  }));
}

export function isBotId(value: string): value is BotId {
  return BOT_CATALOG.some((bot) => bot.id === value);
}

export function botDisplayName(bot: Pick<Bot, "name" | "nameFr">, locale: "en" | "fr"): string {
  return locale === "fr" ? bot.nameFr : bot.name;
}

export function botJob(bot: Pick<Bot, "job" | "jobFr">, locale: "en" | "fr"): string {
  return locale === "fr" ? bot.jobFr : bot.job;
}

export function routeBot(text: string): BotId {
  const low = text.toLowerCase();
  if (/\b(sms|imessage|email|e-?mail|mail|message|whatsapp|texte?r?|courriel)\b/i.test(low)) {
    return "comms";
  }
  if (/\b(search|recherche|look up|cite|source|news|actualit)\b/i.test(low)) {
    return "research";
  }
  if (
    /\b(maps|plans|itin[eé]raire|appelle|call|photos?|notes?|rappels?|calendrier|safari|ouvre|open)\b/i.test(
      low,
    )
  ) {
    return "iphone";
  }
  if (/\b(write|r[eé]dig|post|script|copy|blog|tableau|table|sheet|csv|image|vid[eé]o|photo)\b/i.test(low)) {
    return "writer";
  }
  if (/\b(plan|agenda|calendar|rdv|remind|rappel|schedule)\b/i.test(low)) {
    return "planner";
  }
  if (/\b(d[eé]pense|expense|invoice|budget|money|argent)\b/i.test(low)) {
    return "money";
  }
  if (/\b(vente|sales|outreach|linkedin|pipeline|prospect)\b/i.test(low)) {
    return "sales";
  }
  if (/\b(\u00e9quipe|team|d[eé]l[eè]gu|coordonne|chef|chief)\b/i.test(low)) {
    return "chef";
  }
  return "chef";
}
