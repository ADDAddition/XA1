import type { Locale } from "./types";

export type ChatStarter = {
  label: string;
  text: string;
  icon?: string;
};

export function chatStarters(locale: Locale): ChatStarter[] {
  if (locale === "fr") {
    return [
      { icon: "🌤", label: "Météo à Montréal et taux USD → CAD", text: "Quelle est la météo à Montréal et combien font 100 USD en CAD ?" },
      { icon: "📊", label: "Tableau de dépenses", text: "tableau dépenses" },
      { icon: "💬", label: "SMS « je suis en route »", text: "sms je suis en route" },
      { icon: "🌙", label: "Itinéraire vers le Louvre", text: "itinéraire Louvre" },
    ];
  }
  return [
    { icon: "🌤", label: "Montreal weather and USD → CAD rate", text: "What is the weather in Montreal and how much is 100 USD in CAD?" },
    { icon: "📊", label: "Expense table", text: "expense table" },
    { icon: "💬", label: "Text “I’m on my way”", text: "text I’m on my way" },
    { icon: "🌙", label: "Directions to the Louvre", text: "directions Louvre" },
  ];
}
