export const SITE_URL = "https://xa1.ai";
export const SITE_NAME = "XA1";
export const SUPPORT_EMAIL = "support@xa1.ai";
export const PRICE_USD = 4.5;
export const PRICE_LABEL = "$4.50";
export const AFFILIATE_RATE = 0.4;
export const AFFILIATE_PER_USER = 1.8;
export const STRIPE_CHECKOUT_URL =
  "https://buy.stripe.com/eVq9AM0Tu0j27DfaNe5Vu0k";
export const IPHONE_SHORTCUT_URL =
  "https://www.icloud.com/shortcuts/b04282251c4e49aabc929c5861536b0b";
export const IPHONE_SHORTCUT_NAME = "Sandbox XA1";
export const XA1_AGENT_API = "https://api.xa1.ai/agent";
export const STORAGE_KEYS = {
  locale: "xa1_lang",
  state: "xa1-ios-state-v7",
  affiliate: "xa1-affiliate-code",
  contact: "xa1-contact-drafts",
  ollama: "xa1-ollama-v1",
} as const;

export const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434";
export const DEFAULT_OLLAMA_MODEL = "dolphin-llama3";
export const OLLAMA_MODELS = ["dolphin-llama3", "huihui_ai/kimi-k2.5-abliterated"] as const;

export const IOS_APPS = [
  { id: "maps", label: "Plans", labelEn: "Maps", url: "https://maps.apple.com/", tint: "#64D2FF", glyph: "🗺️" },
  { id: "sms", label: "SMS", labelEn: "SMS", url: "sms:", tint: "#30D158", glyph: "💬" },
  { id: "tel", label: "Appel", labelEn: "Phone", url: "tel:", tint: "#30D158", glyph: "📞" },
  { id: "mail", label: "Mail", labelEn: "Mail", url: "mailto:", tint: "#0A84FF", glyph: "✉️" },
  { id: "facetime", label: "FaceTime", labelEn: "FaceTime", url: "facetime:", tint: "#30D158", glyph: "📹" },
  { id: "whatsapp", label: "WhatsApp", labelEn: "WhatsApp", url: "https://wa.me/", tint: "#25D366", glyph: "🟢" },
  { id: "photos", label: "Photos", labelEn: "Photos", url: "photos-redirect://", tint: "#FF453A", glyph: "🖼️" },
  { id: "notes", label: "Notes", labelEn: "Notes", url: "mobilenotes://", tint: "#FFD60A", glyph: "📝" },
  { id: "calendar", label: "Calendrier", labelEn: "Calendar", url: "calshow:", tint: "#FF453A", glyph: "📅" },
  { id: "reminders", label: "Rappels", labelEn: "Reminders", url: "x-apple-reminderkit://", tint: "#FF9F0A", glyph: "✅" },
  { id: "music", label: "Musique", labelEn: "Music", url: "music://", tint: "#FF2D55", glyph: "🎵" },
  { id: "podcasts", label: "Podcasts", labelEn: "Podcasts", url: "podcasts://", tint: "#BF5AF2", glyph: "🎙️" },
  { id: "contacts", label: "Contacts", labelEn: "Contacts", url: "contacts://", tint: "#8E8E93", glyph: "👤" },
  { id: "files", label: "Fichiers", labelEn: "Files", url: "shareddocuments://", tint: "#0A84FF", glyph: "📁" },
  { id: "voice", label: "Mémos", labelEn: "Voice Memos", url: "voicememos://", tint: "#FF453A", glyph: "🔴" },
  { id: "clock", label: "Horloge", labelEn: "Clock", url: "clock-worldclock://", tint: "#1C1C1E", glyph: "🕐" },
  { id: "weather", label: "Météo", labelEn: "Weather", url: "weather://", tint: "#64D2FF", glyph: "☀️" },
  { id: "wallet", label: "Wallet", labelEn: "Wallet", url: "shoebox://", tint: "#000000", glyph: "💳" },
  { id: "health", label: "Santé", labelEn: "Health", url: "x-apple-health://", tint: "#FF2D55", glyph: "❤️" },
  { id: "books", label: "Livres", labelEn: "Books", url: "ibooks://", tint: "#FF9F0A", glyph: "📚" },
  { id: "news", label: "News", labelEn: "News", url: "applenews://", tint: "#FF453A", glyph: "📰" },
  { id: "tv", label: "TV", labelEn: "TV", url: "videos://", tint: "#000000", glyph: "📺" },
  { id: "home", label: "Maison", labelEn: "Home", url: "com.apple.home://", tint: "#FF9F0A", glyph: "🏠" },
  { id: "find", label: "Localiser", labelEn: "Find My", url: "findmy://", tint: "#64D2FF", glyph: "📍" },
  { id: "translate", label: "Traduire", labelEn: "Translate", url: "translate://", tint: "#0A84FF", glyph: "🌐" },
  { id: "settings", label: "Réglages", labelEn: "Settings", url: "App-prefs:", tint: "#8E8E93", glyph: "⚙️" },
  { id: "store", label: "App Store", labelEn: "App Store", url: "https://apps.apple.com", tint: "#0A84FF", glyph: "" },
  { id: "shortcuts", label: "Raccourcis", labelEn: "Shortcuts", url: "shortcuts://", tint: "#FF453A", glyph: "⚡" },
  { id: "safari", label: "Safari", labelEn: "Safari", url: "https://www.google.com", tint: "#0A84FF", glyph: "🧭" },
  { id: "youtube", label: "YouTube", labelEn: "YouTube", url: "https://www.youtube.com", tint: "#FF453A", glyph: "▶" },
  { id: "instagram", label: "Instagram", labelEn: "Instagram", url: "instagram://app", tint: "#FF2D55", glyph: "📷" },
  { id: "x", label: "X", labelEn: "X", url: "twitter://", tint: "#000000", glyph: "𝕏" },
  { id: "telegram", label: "Telegram", labelEn: "Telegram", url: "tg://", tint: "#34AADC", glyph: "✈️" },
  { id: "spotify", label: "Spotify", labelEn: "Spotify", url: "spotify://", tint: "#1DB954", glyph: "🎧" },
] as const;
