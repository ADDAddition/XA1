import type { Locale } from "./types";

export type Skill = {
  id: string;
  icon: string;
  name: { fr: string; en: string };
  detail: { fr: string; en: string };
  endpoint: string;
};

/** Modular tools & skills active in production on xa1.ai. */
export const XA1_SKILLS: Skill[] = [
  {
    id: "agent",
    icon: "✦",
    name: { fr: "Agent IA multi-tours", en: "Multi-turn AI agent" },
    detail: {
      fr: "Conversation avec contexte, réponses et plans d’actions.",
      en: "Conversation with context, answers and action plans.",
    },
    endpoint: "Llama 4 Scout · /api/agent",
  },
  {
    id: "web",
    icon: "🌐",
    name: { fr: "Recherche et lecture web", en: "Web Search & Reader" },
    detail: {
      fr: "Cherche sur le web ou résume un lien directement dans le chat.",
      en: "Searches the web or summarises a link right in the chat.",
    },
    endpoint: "/web",
  },
  {
    id: "ios",
    icon: "⚡",
    name: { fr: "87 actions iOS Sandbox XA1", en: "87 iOS actions Sandbox XA1" },
    detail: {
      fr: "9 catégories, commandes /, Siri et bouton Action.",
      en: "9 categories, / commands, Siri and Action Button.",
    },
    endpoint: "Sandbox XA1 · /api/shortcut",
  },
  {
    id: "vision",
    icon: "👁",
    name: { fr: "Vision IA", en: "AI Vision" },
    detail: {
      fr: "Décrit et analyse les images envoyées dans le chat.",
      en: "Describes and analyses images sent in the chat.",
    },
    endpoint: "/api/agent",
  },
  {
    id: "image",
    icon: "🎨",
    name: { fr: "Génération d’images Flux", en: "Flux Image generation" },
    detail: {
      fr: "Crée une image à partir d’une description.",
      en: "Creates an image from a description.",
    },
    endpoint: "Flux · /api/image",
  },
  {
    id: "queue",
    icon: "🗂",
    name: { fr: "File arrière-plan", en: "Background queue" },
    detail: {
      fr: "Empile des actions que Sandbox XA1 enchaîne plus tard.",
      en: "Stacks actions that Sandbox XA1 runs later.",
    },
    endpoint: "/api/queue",
  },
  {
    id: "files",
    icon: "📄",
    name: { fr: "Fichiers et CSV", en: "Files & CSV" },
    detail: {
      fr: "Lit tes fichiers texte et CSV pour les analyser.",
      en: "Reads your text and CSV files to analyse them.",
    },
    endpoint: "/api/agent",
  },
  {
    id: "macros",
    icon: "🔁",
    name: { fr: "Macros et habitudes", en: "Macros & Habits" },
    detail: {
      fr: "Routines enregistrées et préférences apprises.",
      en: "Saved routines and learned preferences.",
    },
    endpoint: "localStorage · /macro",
  },
];

export function skillName(skill: Skill, locale: Locale): string {
  return locale === "fr" ? skill.name.fr : skill.name.en;
}
