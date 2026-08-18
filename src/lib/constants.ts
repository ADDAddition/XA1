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
export const IPHONE_SHORTCUT_NAME = "XA1";
export const XA1_AGENT_API = "https://api.xa1.ai/agent";
export const STORAGE_KEYS = {
  locale: "xa1_lang",
  state: "xa1-ios-state-v6",
  affiliate: "xa1-affiliate-code",
  contact: "xa1-contact-drafts",
} as const;

export const IOS_APPS = [
  { id: "maps", label: "Plans", labelEn: "Maps", url: "https://maps.apple.com/" },
  { id: "sms", label: "Messages", labelEn: "Messages", url: "sms:" },
  { id: "tel", label: "Appel", labelEn: "Phone", url: "tel:" },
  { id: "mail", label: "Mail", labelEn: "Mail", url: "mailto:" },
  { id: "facetime", label: "FaceTime", labelEn: "FaceTime", url: "facetime:" },
  { id: "whatsapp", label: "WhatsApp", labelEn: "WhatsApp", url: "https://wa.me/" },
  { id: "photos", label: "Photos", labelEn: "Photos", url: "photos-redirect://" },
  { id: "notes", label: "Notes", labelEn: "Notes", url: "mobilenotes://" },
  { id: "calendar", label: "Calendrier", labelEn: "Calendar", url: "calshow:" },
  { id: "reminders", label: "Rappels", labelEn: "Reminders", url: "x-apple-reminderkit://" },
  { id: "music", label: "Musique", labelEn: "Music", url: "music://" },
  { id: "podcasts", label: "Podcasts", labelEn: "Podcasts", url: "podcasts://" },
  { id: "contacts", label: "Contacts", labelEn: "Contacts", url: "contacts://" },
  { id: "files", label: "Fichiers", labelEn: "Files", url: "shareddocuments://" },
  { id: "voice", label: "Mémos", labelEn: "Voice Memos", url: "voicememos://" },
  { id: "clock", label: "Horloge", labelEn: "Clock", url: "clock-worldclock://" },
  { id: "weather", label: "Météo", labelEn: "Weather", url: "weather://" },
  { id: "wallet", label: "Wallet", labelEn: "Wallet", url: "shoebox://" },
  { id: "health", label: "Santé", labelEn: "Health", url: "x-apple-health://" },
  { id: "books", label: "Livres", labelEn: "Books", url: "ibooks://" },
  { id: "news", label: "News", labelEn: "News", url: "applenews://" },
  { id: "tv", label: "TV", labelEn: "TV", url: "videos://" },
  { id: "home", label: "Maison", labelEn: "Home", url: "com.apple.home://" },
  { id: "find", label: "Localiser", labelEn: "Find My", url: "findmy://" },
  { id: "translate", label: "Traduire", labelEn: "Translate", url: "translate://" },
  { id: "settings", label: "Réglages", labelEn: "Settings", url: "App-prefs:" },
  { id: "store", label: "App Store", labelEn: "App Store", url: "https://apps.apple.com" },
  { id: "shortcuts", label: "Raccourcis", labelEn: "Shortcuts", url: "shortcuts://" },
  { id: "safari", label: "Safari", labelEn: "Safari", url: "https://www.google.com" },
  { id: "youtube", label: "YouTube", labelEn: "YouTube", url: "https://www.youtube.com" },
  { id: "instagram", label: "Instagram", labelEn: "Instagram", url: "instagram://app" },
  { id: "x", label: "X", labelEn: "X", url: "twitter://" },
  { id: "telegram", label: "Telegram", labelEn: "Telegram", url: "tg://" },
  { id: "spotify", label: "Spotify", labelEn: "Spotify", url: "spotify://" },
] as const;
