import type { Locale } from "./types";

export type ChatStarter = {
  label: string;
  text: string;
};

export function chatStarters(locale: Locale): ChatStarter[] {
  if (locale === "fr") {
    return [
      { label: "itinéraire Louvre", text: "itinéraire Louvre" },
      { label: "sms je suis en route", text: "sms je suis en route" },
      { label: "tableau", text: "tableau dépenses" },
    ];
  }
  return [
    { label: "directions Louvre", text: "directions Louvre" },
    { label: "text I’m on my way", text: "text I’m on my way" },
    { label: "table", text: "expense table" },
  ];
}
