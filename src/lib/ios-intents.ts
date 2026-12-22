import { IPHONE_SHORTCUT_NAME } from "./constants";
import type { IosIntent } from "./types";

export function buildXa1ShortcutUrl(command: string): string {
  const text = encodeURIComponent(command.trim());
  return `shortcuts://run-shortcut?name=${encodeURIComponent(IPHONE_SHORTCUT_NAME)}&input=text&text=${text}`;
}

function after(text: string, pattern: RegExp): string {
  const cleaned = text.replace(pattern, "").trim();
  return cleaned || text;
}

export function resolveIosIntent(raw: string): IosIntent | null {
  const text = String(raw || "").trim();
  if (!text) return null;
  const low = text.toLowerCase();
  const enc = encodeURIComponent;

  if (
    /\b(itin[eé]raire|apple maps|direction vers|directions to|navigate to|aller (a|à|vers)|route vers|go to)\b/i.test(
      text,
    ) ||
    /\b(ouvre|open)\s+(maps|plans)\b/i.test(low)
  ) {
    const query = after(text, /^.*?\b(vers|to|à|a|est|maps|plans)\s+/i);
    return {
      app: "Maps",
      text: `Open Maps for ${query}`,
      textFr: `Ouvrir Plans pour ${query}`,
      url: `https://maps.apple.com/?q=${enc(query)}`,
    };
  }

  if (/^(ouvre|open|envoie|send)?\s*whatsapp\b/i.test(low)) {
    const body = after(text, /^.*?\bwhatsapp\b[\s:,-]*/i);
    return {
      app: "WhatsApp",
      text: "Open WhatsApp with a draft",
      textFr: "Ouvrir WhatsApp avec un brouillon",
      url: `https://wa.me/?text=${enc(body)}`,
    };
  }

  if (/^(sms|imessage|envoie?\s*(un\s*)?(sms|message)|text(?:e|er)?)\b/i.test(low)) {
    const body = after(text, /^.*?\b(message|sms|imessage|texte?r?)\b[\s:,-]*/i);
    return {
      app: "Messages",
      text: "Open Messages with a draft",
      textFr: "Ouvrir Messages avec un brouillon",
      url: `sms:&body=${enc(body)}`,
    };
  }

  if (/\b(appelle|appeler|call|tel|phone)\b/i.test(low)) {
    const number = text.replace(/[^\d+]/g, "");
    if (number.length >= 7) {
      return {
        app: "Phone",
        text: `Call ${number}`,
        textFr: `Appeler ${number}`,
        url: `tel:${number}`,
      };
    }
  }

  if (/\b(ouvre|open)\s+(e-?mail|mail|courriel)\b/i.test(low) || /^mailto:/i.test(low)) {
    const match = text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i);
    return {
      app: "Mail",
      text: "Open Mail with a draft",
      textFr: "Ouvrir Mail avec un brouillon",
      url: `mailto:${match ? match[0] : ""}`,
    };
  }

  if (/\b(ouvre|open)\s+(m[eé]t[eé]o|weather)\b/i.test(low)) {
    const place = after(text, /^.*?\b(m[eé]t[eé]o|weather)\b\s*(à|a|to|in)?\s*/i);
    return {
      app: "Weather",
      text: `Check weather for ${place}`,
      textFr: `Météo pour ${place}`,
      url: `https://www.google.com/search?q=${enc(`weather ${place}`)}`,
    };
  }

  if (/\b(ouvre|open|cherche sur|search)\s+youtube\b/i.test(low)) {
    const query = after(text, /^.*?\byoutube\b\s*/i);
    return {
      app: "YouTube",
      text: `Search YouTube for ${query}`,
      textFr: `Chercher ${query} sur YouTube`,
      url: `https://www.youtube.com/results?search_query=${enc(query)}`,
    };
  }

  if (/\b(ouvre|open|joue|play)\s+(la\s+)?(musique|music|apple music)\b/i.test(low)) {
    const query = after(text, /^.*?\b(musique|music)\b\s*/i);
    return {
      app: "Music",
      text: `Search Apple Music for ${query}`,
      textFr: `Chercher ${query} dans Musique`,
      url: `https://music.apple.com/search?term=${enc(query)}`,
    };
  }

  if (/\b(ouvre|open)\s+(rappels?|reminders?)\b/i.test(low)) {
    return {
      app: "Reminders",
      text: "Open Reminders",
      textFr: "Ouvrir Rappels",
      url: "x-apple-reminderkit://",
    };
  }

  if (/\b(ouvre|open)\s+(le\s+)?(calendrier|agenda|calendar)\b/i.test(low)) {
    return {
      app: "Calendar",
      text: "Open Calendar",
      textFr: "Ouvrir Calendrier",
      url: "calshow:",
    };
  }

  if (/\b(ouvre|open)\s+(l['’]app\s+)?photos?\b/i.test(low)) {
    return {
      app: "Photos",
      text: "Open Photos",
      textFr: "Ouvrir Photos",
      url: "photos-redirect://",
    };
  }

  if (/\b(ouvre|open|cherche sur)\s+app store\b/i.test(low)) {
    const query = after(text, /^.*?\bapp store\b\s*/i);
    return {
      app: "App Store",
      text: `Search the App Store for ${query}`,
      textFr: `Chercher ${query} sur l’App Store`,
      url: `https://apps.apple.com/search?term=${enc(query)}`,
    };
  }

  if (/\b(ouvre|open)\s+notes?\b/i.test(low)) {
    return {
      app: "Notes",
      text: "Open Notes",
      textFr: "Ouvrir Notes",
      url: "mobilenotes://",
    };
  }

  if (/\b(ouvre|open)\s+(contacts?|carnet)\b/i.test(low)) {
    return {
      app: "Contacts",
      text: "Open Contacts",
      textFr: "Ouvrir Contacts",
      url: "contacts://",
    };
  }

  if (/\b(raccourci xa1|raccourci sandbox xa1|run shortcut|lance le raccourci|execute(?:r)? (?:le )?raccourci)\b/i.test(low)) {
    return {
      app: "Shortcuts",
      text: "Run the XA1 shortcut",
      textFr: "Lancer le raccourci XA1",
      url: buildXa1ShortcutUrl(text),
    };
  }

  if (/\b(ouvre|open)\s+(raccourcis|shortcuts)\b/i.test(low)) {
    return {
      app: "Shortcuts",
      text: "Open Shortcuts",
      textFr: "Ouvrir Raccourcis",
      url: "shortcuts://",
    };
  }

  if (/\b(ouvre safari|open safari|cherche sur le web|search the web)\b/i.test(low)) {
    const query = after(text, /^.*?\b(safari|web|cherche|search)\b\s*(sur|on|for)?\s*/i);
    return {
      app: "Safari",
      text: `Search the web for ${query}`,
      textFr: `Chercher ${query} sur le web`,
      url: `https://www.google.com/search?q=${enc(query)}`,
    };
  }

  if (/\b(fichiers|files|documents)\b/i.test(low) && /\b(ouvre|open)\b/i.test(low)) {
    return {
      app: "Files",
      text: "Open Files",
      textFr: "Ouvrir Fichiers",
      url: "shareddocuments://",
    };
  }

  if (/\b(ouvre|open)\s+(les\s+)?(r[eé]glages|settings)\b/i.test(low)) {
    return {
      app: "Settings",
      text: "Open Settings",
      textFr: "Ouvrir Réglages",
      url: "App-prefs:",
    };
  }

  return null;
}

export function resolveIosIntents(raw: string): IosIntent[] {
  const text = String(raw || "").trim();
  if (!text) return [];
  const parts = text
    .split(/\s*(?:,|;|puis|then|et ensuite|and then)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
  const found: IosIntent[] = [];
  for (const part of parts) {
    const intent = resolveIosIntent(part);
    if (intent) found.push(intent);
  }
  if (found.length === 0) {
    const one = resolveIosIntent(text);
    if (one) found.push(one);
  }
  return found;
}

export function detectLocaleFromText(text: string): "en" | "fr" {
  if (
    /[àâçéèêëîïôùûüÿœ]|\b(le|la|les|un|une|des|je|tu|nous|vous|ouvre|envoie|cherche|rappelle|itinéraire)\b/i.test(
      text,
    )
  ) {
    return "fr";
  }
  return "en";
}
