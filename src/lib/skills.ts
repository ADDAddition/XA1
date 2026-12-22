import type { Locale } from "./types";

export type Skill = {
  id: string;
  icon: string;
  name: { fr: string; en: string };
  detail: { fr: string; en: string };
  endpoint: string;
};

/** Modular free tools & skills active in production on xa1.ai. */
export const XA1_SKILLS: Skill[] = [
  {
    id: "router",
    icon: "✦",
    name: { fr: "Routeur IA multi-modèles", en: "Multi-model AI Router" },
    detail: {
      fr: "GPT-OSS 120B (Thinking), Qwen 2.5 Coder 32B, Llama 3.3 70B & Llama 4 Scout.",
      en: "GPT-OSS 120B (Thinking), Qwen 2.5 Coder 32B, Llama 3.3 70B & Llama 4 Scout.",
    },
    endpoint: "Workers AI · /api/agent",
  },
  {
    id: "web",
    icon: "🌐",
    name: { fr: "Recherche & lecture web", en: "Web Search & Reader" },
    detail: {
      fr: "DuckDuckGo, Wikipedia, GitHub, HackerNews, arXiv et lecture de pages publiques.",
      en: "DuckDuckGo, Wikipedia, GitHub, HackerNews, arXiv & public page reader.",
    },
    endpoint: "web_search · web_fetch",
  },
  {
    id: "weather",
    icon: "☀",
    name: { fr: "Météo en direct", en: "Live Weather" },
    detail: {
      fr: "Conditions actuelles et prévisions 3 jours partout dans le monde.",
      en: "Current conditions and 3-day forecasts worldwide.",
    },
    endpoint: "Open-Meteo · weather",
  },
  {
    id: "finance",
    icon: "₿",
    name: { fr: "Devises & Crypto", en: "FX & Crypto Rates" },
    detail: {
      fr: "Taux de change BCE en direct et prix crypto (BTC, ETH, SOL, DOGE…).",
      en: "Live ECB exchange rates and crypto prices (BTC, ETH, SOL, DOGE…).",
    },
    endpoint: "Frankfurter · CoinGecko",
  },
  {
    id: "news",
    icon: "📰",
    name: { fr: "Actualités RSS", en: "Live News RSS" },
    detail: {
      fr: "Lecture en direct de flux d’actualités publics (Radio-Canada, BBC, HN…).",
      en: "Live public news feeds (Radio-Canada, BBC, Hacker News…).",
    },
    endpoint: "news_rss",
  },
  {
    id: "compute",
    icon: "∑",
    name: { fr: "Calcul & conversions", en: "Scientific Compute" },
    detail: {
      fr: "Maths exactes, conversions d’unités, fuseaux horaires, stats et SHA-256.",
      en: "Exact math, unit & timezone conversions, stats and SHA-256.",
    },
    endpoint: "compute",
  },
  {
    id: "memory",
    icon: "🧠",
    name: { fr: "Mémoire persistante KV", en: "Persistent KV Memory" },
    detail: {
      fr: "Retient tes faits et préférences entre sessions, isolée par UUID unique.",
      en: "Remembers your facts and preferences across sessions, isolated by UUID.",
    },
    endpoint: "XA1_DESK_KV · /api/memory",
  },
  {
    id: "ios",
    icon: "⚡",
    name: { fr: "87 actions iOS + File", en: "87 iOS Actions + Queue" },
    detail: {
      fr: "Exécution automatique sur iPhone, Sandbox XA1 et file arrière-plan.",
      en: "Automatic iPhone execution, Sandbox XA1 and background queue.",
    },
    endpoint: "Sandbox XA1 · /api/queue",
  },
  {
    id: "vision",
    icon: "👁",
    name: { fr: "Vision IA", en: "AI Vision" },
    detail: {
      fr: "Analyse et décrit les images envoyées dans le chat.",
      en: "Analyses and describes images sent in the chat.",
    },
    endpoint: "Llama 4 Scout Vision",
  },
  {
    id: "image",
    icon: "🎨",
    name: { fr: "Images HD Flux", en: "Flux HD Images" },
    detail: {
      fr: "Génère des images haute définition directement dans le chat.",
      en: "Generates high-definition images right inside the chat.",
    },
    endpoint: "Flux · /api/image",
  },
  {
    id: "files",
    icon: "📄",
    name: { fr: "Fichiers & Codes QR", en: "Files & QR Codes" },
    detail: {
      fr: "Génère .md, .csv, .json, .ics, .html et codes QR SVG téléchargeables.",
      en: "Generates downloadable .md, .csv, .json, .ics, .html & SVG QR codes.",
    },
    endpoint: "create_file",
  },
  {
    id: "voice",
    icon: "🎙",
    name: { fr: "Voix gratuite", en: "Free Voice" },
    detail: {
      fr: "Dictée micro (Web Speech + Whisper v3 Turbo) et lecture vocale des réponses.",
      en: "Mic dictation (Web Speech + Whisper v3 Turbo) & spoken replies.",
    },
    endpoint: "Whisper · /api/transcribe",
  },
];

export function skillName(skill: Skill, locale: Locale): string {
  return locale === "fr" ? skill.name.fr : skill.name.en;
}
