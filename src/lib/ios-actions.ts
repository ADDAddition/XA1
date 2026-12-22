import { IPHONE_SHORTCUT_NAME, SITE_URL } from "./constants";
import type { IosActionStep, Locale, Macro } from "./types";

export type ActionCategoryId =
  | "comms"
  | "productivity"
  | "system"
  | "accessibility"
  | "apps"
  | "media"
  | "files_dev"
  | "home_health"
  | "logic";

export const IOS_ACTION_CATEGORIES: readonly {
  id: ActionCategoryId;
  icon: string;
  labelFr: string;
  labelEn: string;
}[] = [
  { id: "comms", icon: "💬", labelFr: "Communication", labelEn: "Communication" },
  { id: "productivity", icon: "📅", labelFr: "Productivité", labelEn: "Productivity" },
  { id: "system", icon: "⚙️", labelFr: "Système & Réseau", labelEn: "System & Network" },
  { id: "accessibility", icon: "🎙️", labelFr: "Accessibilité & Écran", labelEn: "Accessibility & Screen" },
  { id: "apps", icon: "📱", labelFr: "Apps, App Store & Maps", labelEn: "Apps, App Store & Maps" },
  { id: "media", icon: "📷", labelFr: "Médias, Caméra & OCR", labelEn: "Media, Camera & OCR" },
  { id: "files_dev", icon: "🛠️", labelFr: "Fichiers & Dev/Pro", labelEn: "Files & Dev/Pro" },
  { id: "home_health", icon: "🏠", labelFr: "Maison & Santé", labelEn: "Home & Health" },
  { id: "logic", icon: "⚡", labelFr: "Logique & Programmation", labelEn: "Logic & Automation" },
] as const;

export type ActionMeta = {
  icon: string;
  labelFr: string;
  labelEn: string;
  category: ActionCategoryId;
  sampleParams?: Record<string, string | number | boolean>;
};

export const IOS_ACTION_CATALOG: Record<string, ActionMeta> = {
  // Communication (10)
  sms: { icon: "💬", labelFr: "Envoyer SMS", labelEn: "Send SMS", category: "comms", sampleParams: { to: "", body: "Bonjour!" } },
  sms_reply: { icon: "↩️", labelFr: "Répondre à un SMS", labelEn: "Reply to SMS", category: "comms", sampleParams: { to: "dernier", body: "Bien reçu!" } },
  whatsapp: { icon: "🟢", labelFr: "WhatsApp", labelEn: "WhatsApp", category: "comms", sampleParams: { to: "", body: "Salut!" } },
  call: { icon: "📞", labelFr: "Appeler", labelEn: "Call", category: "comms", sampleParams: { number: "" } },
  facetime: { icon: "🎥", labelFr: "FaceTime", labelEn: "FaceTime", category: "comms", sampleParams: { contact: "", video: true } },
  email: { icon: "✉️", labelFr: "Envoyer courriel", labelEn: "Send Email", category: "comms", sampleParams: { to: "", subject: "Suivi", body: "" } },
  email_reply: { icon: "📧", labelFr: "Répondre à un courriel", labelEn: "Reply to Email", category: "comms", sampleParams: { subject: "dernier", body: "Merci pour votre message." } },
  mail_search: { icon: "🔎", labelFr: "Chercher un courriel", labelEn: "Search Mail", category: "comms", sampleParams: { query: "facture" } },
  airdrop: { icon: "📡", labelFr: "AirDrop", labelEn: "AirDrop", category: "comms", sampleParams: { item: "clipboard" } },
  share_sheet: { icon: "📤", labelFr: "Partager (iOS)", labelEn: "Share Sheet", category: "comms", sampleParams: { text: "" } },

  // Productivity (11)
  reminder: { icon: "✅", labelFr: "Créer rappel", labelEn: "Create Reminder", category: "productivity", sampleParams: { title: "Rappel XA1" } },
  reminder_list: { icon: "📋", labelFr: "Lire rappels", labelEn: "List Reminders", category: "productivity", sampleParams: { list: "Aujourd'hui" } },
  calendar_event: { icon: "📅", labelFr: "Créer événement", labelEn: "Calendar Event", category: "productivity", sampleParams: { title: "Rendez-vous", start: "14:00" } },
  calendar_today: { icon: "🗓️", labelFr: "Agenda du jour", labelEn: "Today's Calendar", category: "productivity" },
  note_create: { icon: "📝", labelFr: "Créer note", labelEn: "Create Note", category: "productivity", sampleParams: { title: "Note XA1", body: "" } },
  note_append: { icon: "➕", labelFr: "Ajouter à une note", labelEn: "Append to Note", category: "productivity", sampleParams: { title: "Journal", text: "" } },
  note_find: { icon: "🔍", labelFr: "Chercher notes", labelEn: "Find Notes", category: "productivity", sampleParams: { query: "" } },
  alarm: { icon: "⏰", labelFr: "Alarme", labelEn: "Alarm", category: "productivity", sampleParams: { time: "07:00", label: "Réveil" } },
  timer: { icon: "⏱️", labelFr: "Minuteur", labelEn: "Timer", category: "productivity", sampleParams: { minutes: 10 } },
  stopwatch: { icon: "⏲️", labelFr: "Chronomètre", labelEn: "Stopwatch", category: "productivity", sampleParams: { command: "start" } },
  contacts_find: { icon: "👤", labelFr: "Chercher contact", labelEn: "Find Contact", category: "productivity", sampleParams: { query: "" } },

  // System, Network & Hardware (21)
  wifi: { icon: "📶", labelFr: "Wi-Fi", labelEn: "Wi-Fi", category: "system", sampleParams: { state: "on" } },
  bluetooth: { icon: "🔵", labelFr: "Bluetooth", labelEn: "Bluetooth", category: "system", sampleParams: { state: "on" } },
  cellular: { icon: "📶", labelFr: "Données cellulaires", labelEn: "Cellular Data", category: "system", sampleParams: { state: "on" } },
  hotspot: { icon: "📡", labelFr: "Partage de connexion", labelEn: "Personal Hotspot", category: "system", sampleParams: { state: "on" } },
  airplane: { icon: "✈️", labelFr: "Mode avion", labelEn: "Airplane Mode", category: "system", sampleParams: { state: "off" } },
  vpn: { icon: "🛡️", labelFr: "VPN", labelEn: "VPN", category: "system", sampleParams: { state: "on" } },
  low_power: { icon: "🔋", labelFr: "Économie d’énergie", labelEn: "Low Power Mode", category: "system", sampleParams: { state: "on" } },
  dark_mode: { icon: "🌑", labelFr: "Mode sombre", labelEn: "Dark Mode", category: "system", sampleParams: { state: "on" } },
  true_tone: { icon: "🎨", labelFr: "True Tone", labelEn: "True Tone", category: "system", sampleParams: { state: "on" } },
  night_shift: { icon: "🌇", labelFr: "Night Shift", labelEn: "Night Shift", category: "system", sampleParams: { state: "on" } },
  orientation_lock: { icon: "🔄", labelFr: "Verrouillage rotation", labelEn: "Orientation Lock", category: "system", sampleParams: { state: "on" } },
  flashlight: { icon: "🔦", labelFr: "Lampe torche", labelEn: "Flashlight", category: "system", sampleParams: { state: "on" } },
  brightness: { icon: "☀️", labelFr: "Luminosité", labelEn: "Brightness", category: "system", sampleParams: { level: 50 } },
  volume: { icon: "🔊", labelFr: "Volume", labelEn: "Volume", category: "system", sampleParams: { level: 50 } },
  silent_mode: { icon: "🔇", labelFr: "Mode silencieux", labelEn: "Silent Mode", category: "system", sampleParams: { state: "on" } },
  focus_mode: { icon: "🎯", labelFr: "Concentration", labelEn: "Focus Mode", category: "system", sampleParams: { name: "Travail", state: "on" } },
  dnd: { icon: "🌙", labelFr: "Ne pas déranger", labelEn: "Do Not Disturb", category: "system", sampleParams: { state: "on" } },
  lock_screen: { icon: "🔒", labelFr: "Verrouiller écran", labelEn: "Lock Screen", category: "system" },
  battery_status: { icon: "⚡", labelFr: "Niveau batterie", labelEn: "Battery Status", category: "system" },
  vibrate: { icon: "📳", labelFr: "Vibrer", labelEn: "Vibrate Device", category: "system" },
  device_info: { icon: "ℹ️", labelFr: "Infos appareil", labelEn: "Device Details", category: "system" },

  // Accessibility & Screen Control (7)
  voice_control: { icon: "🎙️", labelFr: "Contrôle vocal", labelEn: "Voice Control", category: "accessibility", sampleParams: { state: "on" } },
  voiceover: { icon: "🗣️", labelFr: "VoiceOver", labelEn: "VoiceOver", category: "accessibility", sampleParams: { state: "off" } },
  assistive_touch: { icon: "🔘", labelFr: "AssistiveTouch", labelEn: "AssistiveTouch", category: "accessibility", sampleParams: { state: "on" } },
  zoom: { icon: "🔎", labelFr: "Zoom écran", labelEn: "Display Zoom", category: "accessibility", sampleParams: { state: "on" } },
  screenshot: { icon: "📸", labelFr: "Capture d’écran", labelEn: "Take Screenshot", category: "accessibility" },
  speak: { icon: "🔊", labelFr: "Parler (Synthèse)", labelEn: "Speak Text", category: "accessibility", sampleParams: { text: "Taper Obtenir" } },
  dictate: { icon: "🎤", labelFr: "Dicter texte", labelEn: "Dictate Text", category: "accessibility", sampleParams: { language: "fr-CA" } },

  // Apps, App Store & Navigation (8)
  open_app: { icon: "📱", labelFr: "Ouvrir app", labelEn: "Open App", category: "apps", sampleParams: { app: "Settings" } },
  open_url: { icon: "🌐", labelFr: "Ouvrir lien", labelEn: "Open URL", category: "apps", sampleParams: { url: "https://xa1.ai" } },
  appstore_search: { icon: "🛍️", labelFr: "Télécharger (App Store)", labelEn: "App Store Search", category: "apps", sampleParams: { term: "Telegram" } },
  maps: { icon: "🗺️", labelFr: "Plans / Itinéraire", labelEn: "Maps / Directions", category: "apps", sampleParams: { destination: "Montréal" } },
  current_location: { icon: "📍", labelFr: "Position actuelle", labelEn: "Current Location", category: "apps" },
  weather: { icon: "🌤️", labelFr: "Météo locale", labelEn: "Current Weather", category: "apps", sampleParams: { location: "current" } },
  travel_time: { icon: "🚗", labelFr: "Temps de trajet", labelEn: "Travel Time", category: "apps", sampleParams: { destination: "Travail" } },
  translate: { icon: "🌍", labelFr: "Traduire texte", labelEn: "Translate Text", category: "apps", sampleParams: { text: "", to: "en" } },

  // Media, Camera, QR & OCR (9)
  take_photo: { icon: "📷", labelFr: "Prendre photo", labelEn: "Take Photo", category: "media", sampleParams: { camera: "back" } },
  take_video: { icon: "🎬", labelFr: "Enregistrer vidéo", labelEn: "Take Video", category: "media" },
  record_audio: { icon: "🎙️", labelFr: "Enregistrer audio", labelEn: "Record Audio", category: "media" },
  media_control: { icon: "🎵", labelFr: "Contrôle média", labelEn: "Media Control", category: "media", sampleParams: { command: "play_pause" } },
  shazam: { icon: "🎶", labelFr: "Shazam (Reconnaître)", labelEn: "Shazam Music", category: "media" },
  scan_qr: { icon: "🔳", labelFr: "Scanner QR / Code-barres", labelEn: "Scan QR / Barcode", category: "media" },
  extract_text_ocr: { icon: "📄", labelFr: "Extraire texte (OCR)", labelEn: "Extract Text (OCR)", category: "media" },
  resize_image: { icon: "🖼️", labelFr: "Redimensionner image", labelEn: "Resize Image", category: "media", sampleParams: { width: 1024 } },
  make_pdf: { icon: "📑", labelFr: "Créer PDF", labelEn: "Make PDF", category: "media" },

  // Files, Clipboard & Dev/Pro (8)
  clipboard_set: { icon: "📋", labelFr: "Copier presse-papiers", labelEn: "Set Clipboard", category: "files_dev", sampleParams: { text: "" } },
  clipboard_get: { icon: "📥", labelFr: "Lire presse-papiers", labelEn: "Get Clipboard", category: "files_dev" },
  file_save: { icon: "💾", labelFr: "Enregistrer fichier", labelEn: "Save File", category: "files_dev", sampleParams: { path: "XA1/export.txt" } },
  file_read: { icon: "📂", labelFr: "Lire fichier", labelEn: "Read File", category: "files_dev", sampleParams: { path: "XA1/notes.txt" } },
  ssh_run: { icon: "💻", labelFr: "Commande SSH", labelEn: "Run Script Over SSH", category: "files_dev", sampleParams: { host: "", command: "uptime" } },
  webhook: { icon: "🔗", labelFr: "Appeler Webhook", labelEn: "Call Webhook", category: "files_dev", sampleParams: { url: "", method: "POST" } },
  url_fetch: { icon: "⬇️", labelFr: "Requête HTTP", labelEn: "Get Contents of URL", category: "files_dev", sampleParams: { url: "https://xa1.ai/api/shortcut" } },
  base64: { icon: "🔐", labelFr: "Encoder/Décoder Base64", labelEn: "Base64 Encode/Decode", category: "files_dev", sampleParams: { mode: "encode" } },

  // Home & Health (5)
  home_scene: { icon: "🏠", labelFr: "Scène Maison (HomeKit)", labelEn: "Home Scene", category: "home_health", sampleParams: { scene: "Bonsoir" } },
  home_control: { icon: "💡", labelFr: "Contrôler accessoire", labelEn: "Control Accessory", category: "home_health", sampleParams: { accessory: "Salon", state: "on" } },
  health_log: { icon: "❤️", labelFr: "Enregistrer Santé", labelEn: "Log Health Sample", category: "home_health", sampleParams: { type: "water", value: 250 } },
  health_read: { icon: "📊", labelFr: "Lire Santé", labelEn: "Find Health Samples", category: "home_health", sampleParams: { type: "steps" } },
  workout_start: { icon: "🏃", labelFr: "Démarrer entraînement", labelEn: "Start Workout", category: "home_health", sampleParams: { type: "walk" } },

  // Logic & Programming (8)
  run_shortcut: { icon: "⚡", labelFr: "Lancer raccourci", labelEn: "Run Shortcut", category: "logic", sampleParams: { name: "Sandbox XA1" } },
  wait: { icon: "⏳", labelFr: "Attendre (sec)", labelEn: "Wait (seconds)", category: "logic", sampleParams: { seconds: 2 } },
  notify: { icon: "🔔", labelFr: "Notification locale", labelEn: "Show Notification", category: "logic", sampleParams: { title: "XA1", body: "Terminé" } },
  alert: { icon: "⚠️", labelFr: "Alerte confirmation", labelEn: "Show Alert", category: "logic", sampleParams: { title: "XA1", message: "Continuer ?" } },
  choose_menu: { icon: "🎛️", labelFr: "Menu de choix", labelEn: "Choose from Menu", category: "logic", sampleParams: { prompt: "Choisir" } },
  repeat: { icon: "🔁", labelFr: "Répéter boucle", labelEn: "Repeat Loop", category: "logic", sampleParams: { count: 3 } },
  if_condition: { icon: "🔀", labelFr: "Condition Si/Sinon", labelEn: "If Condition", category: "logic", sampleParams: { check: "battery < 20" } },
  learn_habit: { icon: "🧠", labelFr: "Mémoriser habitude", labelEn: "Learn Habit", category: "logic", sampleParams: { habit: "" } },
};

export const IOS_ACTION_NAMES = Object.keys(IOS_ACTION_CATALOG);

export function isValidIosAction(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(IOS_ACTION_CATALOG, name);
}

export function buildAppStoreSearchUrl(term: string): string {
  const clean = term.trim() || "XA1";
  return `itms-apps://search.itunes.apple.com/WebObjects/MZSearch.woa/wa/search?media=software&term=${encodeURIComponent(clean)}`;
}

export function buildSandboxPayload(steps: IosActionStep[], returnUrl?: string): {
  version: 2;
  return_url: string;
  steps: IosActionStep[];
} {
  const fallbackReturn = `${SITE_URL}/app`;
  return {
    version: 2,
    return_url: returnUrl || fallbackReturn,
    steps,
  };
}

export function buildSandboxCallbackUrl(steps: IosActionStep[], returnUrl?: string): string {
  const targetReturn = returnUrl || `${SITE_URL}/app`;
  const payload = buildSandboxPayload(steps, targetReturn);
  const json = JSON.stringify(payload);
  const successUrl = `${targetReturn}?xa1_result=ok&xa1_steps=${steps.length}`;
  const cancelUrl = `${targetReturn}?xa1_result=cancelled`;
  return (
    `shortcuts://x-callback-url/run-shortcut?name=${encodeURIComponent(IPHONE_SHORTCUT_NAME)}` +
    `&input=text&text=${encodeURIComponent(json)}` +
    `&x-success=${encodeURIComponent(successUrl)}` +
    `&x-cancel=${encodeURIComponent(cancelUrl)}`
  );
}

export function describeActionStep(step: IosActionStep, locale: Locale): {
  icon: string;
  title: string;
  detail: string;
  directUrl?: string;
} {
  const meta = isValidIosAction(step.action)
    ? IOS_ACTION_CATALOG[step.action]
    : { icon: "⚡", labelFr: step.action, labelEn: step.action, category: "logic" as const };
  const title = locale === "fr" ? meta.labelFr : meta.labelEn;
  const params = step.params || {};
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
    .map(([key, value]) => `${key}: ${String(value)}`);

  let directUrl: string | undefined;
  if (step.action === "appstore_search") {
    const term = String(params.term || params.app || params.query || "").trim();
    if (term) directUrl = buildAppStoreSearchUrl(term);
  } else if (step.action === "open_url" && typeof params.url === "string" && /^https?:\/\//i.test(params.url)) {
    directUrl = params.url;
  }

  return {
    icon: meta.icon,
    title,
    detail: parts.join(" · "),
    directUrl,
  };
}

export function sanitizeActionSteps(raw: unknown): IosActionStep[] {
  if (!Array.isArray(raw)) return [];
  const out: IosActionStep[] = [];
  for (const item of raw.slice(0, 25)) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const action = String(rec.action ?? "").trim();
    if (!isValidIosAction(action)) continue;
    const paramsRaw = rec.params && typeof rec.params === "object" ? (rec.params as Record<string, unknown>) : {};
    const params: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(paramsRaw)) {
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
        params[k.slice(0, 40)] = typeof v === "string" ? v.slice(0, 500) : v;
      }
    }
    out.push({ action, params });
  }
  return out;
}

function matchBalancedJson(text: string, start: number): number {
  const open = text[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function actionItemsOf(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") {
    const rec = value as Record<string, unknown>;
    if (Array.isArray(rec.steps)) return rec.steps;
    if (Array.isArray(rec.actions)) return rec.actions;
  }
  return null;
}

function looksLikeActionJson(value: unknown): boolean {
  const items = actionItemsOf(value);
  if (!items) return false;
  if (!Array.isArray(value) && value && typeof value === "object") {
    const rec = value as Record<string, unknown>;
    if ("version" in rec || "steps" in rec) return true;
  }
  return items.some(
    (it) => it && typeof it === "object" && (typeof (it as Record<string, unknown>).action === "string" || typeof (it as Record<string, unknown>).kind === "string"),
  );
}

/** Accepts {action, params}, {kind, args}, {type, parameters} and flat fields. */
function normalizeActionItems(value: unknown): IosActionStep[] {
  const items = actionItemsOf(value) ?? [];
  const mapped = items.map((it) => {
    if (!it || typeof it !== "object") return it;
    const rec = it as Record<string, unknown>;
    const action = rec.action ?? rec.kind ?? rec.type ?? rec.name;
    const params: Record<string, unknown> = {};
    const src = rec.params ?? rec.args ?? rec.parameters;
    if (src && typeof src === "object") Object.assign(params, src as Record<string, unknown>);
    for (const [k, v] of Object.entries(rec)) {
      if (["action", "kind", "type", "name", "params", "args", "parameters"].includes(k)) continue;
      params[k] = v;
    }
    return { action, params };
  });
  return sanitizeActionSteps(mapped);
}

/**
 * Client-side safety net: extracts iOS actions from ACTIONS_JSON, ```json fences,
 * raw {"version":2,"steps":[...]} objects or [{"action":...}] arrays, and removes
 * every such block from the text shown in the chat bubble.
 */
export function extractActionsBlock(text: string): { cleanText: string; actions: IosActionStep[] } {
  const source = String(text ?? "");
  const actions: IosActionStep[] = [];
  const ranges: [number, number][] = [];

  const fenceRe = /```[ \t]*([\w-]*)[ \t]*\n?([\s\S]*?)```/g;
  let fm: RegExpExecArray | null;
  while ((fm = fenceRe.exec(source))) {
    const body = fm[2].trim();
    if (!/^[\[{]/.test(body)) continue;
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(body);
    } catch {
      continue;
    }
    const rec = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
    const toolKey = body.match(/^\{\s*"([a-z_]+)"\s*:/i)?.[1] || "";
    const isToolJson =
      Boolean(rec && typeof rec.tool === "string") ||
      (Array.isArray(parsed) && parsed.length > 0 && parsed.every((it) => it && typeof it === "object" && typeof (it as Record<string, unknown>).tool === "string")) ||
      toolKey === "ios_actions";
    if (!looksLikeActionJson(parsed) && !isToolJson) continue;
    if (looksLikeActionJson(parsed)) actions.push(...normalizeActionItems(parsed));
    else if (rec && rec.tool === "ios_actions") actions.push(...normalizeActionItems(rec.args && typeof rec.args === "object" ? rec.args : rec));
    else if (rec && rec.ios_actions && typeof rec.ios_actions === "object") actions.push(...normalizeActionItems(rec.ios_actions));
    ranges.push([fm.index, fm.index + fm[0].length]);
  }

  const inRange = (idx: number) => ranges.some(([s, e]) => idx >= s && idx < e);
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if ((ch !== "{" && ch !== "[") || inRange(i)) continue;
    const end = matchBalancedJson(source, i);
    if (end === -1) continue;
    const slice = source.slice(i, end);
    if (ch === "{") {
      const keyMatch = slice.match(/^\{\s*"([a-z_]+)"\s*:/i);
      const key = keyMatch ? keyMatch[1] : "";
      if (key === "ios_actions") {
        let obj: Record<string, unknown> | null = null;
        try {
          obj = JSON.parse(slice) as Record<string, unknown>;
        } catch {
          obj = null;
        }
        if (obj && obj[key] && typeof obj[key] === "object") normalizeActionItems(obj[key]).forEach((a) => actions.push(a));
        ranges.push([i, end]);
        i = end - 1;
        continue;
      }
    }
    // Raw server tool-call JSON leaked into the reply: {"tool":"ios_actions","args":{...}} or [{"tool":...}]
    if (/"tool"\s*:/.test(slice)) {
      let parsedTool: unknown = null;
      try {
        parsedTool = JSON.parse(slice);
      } catch {
        parsedTool = undefined;
      }
      const toolItems =
        parsedTool && typeof parsedTool === "object" && !Array.isArray(parsedTool) && typeof (parsedTool as Record<string, unknown>).tool === "string"
          ? [parsedTool as Record<string, unknown>]
          : Array.isArray(parsedTool) && parsedTool.length > 0 && parsedTool.every((x) => x && typeof x === "object" && typeof (x as Record<string, unknown>).tool === "string")
            ? (parsedTool as Record<string, unknown>[])
            : null;
      if (toolItems || parsedTool === undefined) {
        for (const it of toolItems ?? []) {
          if (it.tool === "ios_actions") normalizeActionItems(it.args && typeof it.args === "object" ? it.args : it).forEach((a) => actions.push(a));
        }
        let s = i;
        const lab = source.slice(0, i).match(/TOOL_CALLS?_JSON\s*:?\s*$/i);
        if (lab) s = i - lab[0].length;
        ranges.push([s, end]);
        i = end - 1;
        continue;
      }
    }
    if (!/"(steps|actions|action|kind)"\s*:/.test(slice)) continue;
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(slice);
    } catch {
      continue;
    }
    if (!looksLikeActionJson(parsed)) continue;
    actions.push(...normalizeActionItems(parsed));
    let s = i;
    const label = source.slice(0, i).match(/(?:ACTIONS_JSON|IOS_ACTIONS|ACTIONS)\s*:?\s*(?:```(?:json)?\s*)?$/i);
    if (label) s = i - label[0].length;
    let e = end;
    const after = source.slice(end).match(/^\s*```/);
    if (after) e = end + after[0].length;
    ranges.push([s, e]);
    i = e - 1;
  }

  if (ranges.length === 0) return { cleanText: source.trim(), actions: [] };
  ranges.sort((a, b) => a[0] - b[0]);
  let cleaned = "";
  let cursor = 0;
  for (const [s, e] of ranges) {
    if (s < cursor) continue;
    cleaned += source.slice(cursor, s);
    cursor = e;
  }
  cleaned += source.slice(cursor);
  cleaned = cleaned
    .replace(/^\s*(?:ACTIONS_JSON|IOS_ACTIONS)\s*:?\s*$/gim, "")
    .replace(/```(?:json)?\s*```/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  cleaned = cleaned
    .replace(/^\s*\{\s*"tool"\s*:\s*"[^"]*"[\s\S]*?\n\s*\}(?=\s|$)/, "")
    .replace(/^\s*\{\s*"ios_actions"\s*:[\s\S]*?\n\s*\}(?=\s|$)/, "")
    .replace(/^\s*\{\s*"(?:version|steps)"\s*:[\s\S]*?\n\s*\}(?=\s|$)/, "")
    .trim();
  cleaned = cleaned
    .split("\n")
    .filter((line) => !/^\s*[\[\]{}(),;]+\s*$/.test(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (/^[\s\[\]{}(),.;:]*$/.test(cleaned)) cleaned = "";
  return { cleanText: cleaned, actions };
}

export const DEFAULT_MACROS: readonly Macro[] = [
  {
    id: "macro-night",
    name: "Mode Nuit",
    nameEn: "Night Mode",
    icon: "🌙",
    builtin: true,
    steps: [
      { action: "dnd", params: { state: "on" } },
      { action: "brightness", params: { level: 10 } },
      { action: "volume", params: { level: 15 } },
      { action: "low_power", params: { state: "on" } },
      { action: "alarm", params: { time: "07:00", label: "Réveil" } },
    ],
  },
  {
    id: "macro-drive",
    name: "Départ Auto",
    nameEn: "Drive Mode",
    icon: "🚗",
    builtin: true,
    steps: [
      { action: "bluetooth", params: { state: "on" } },
      { action: "volume", params: { level: 70 } },
      { action: "maps", params: { destination: "Travail" } },
      { action: "media_control", params: { command: "play" } },
    ],
  },
  {
    id: "macro-focus",
    name: "Focus Travail",
    nameEn: "Work Focus",
    icon: "🎯",
    builtin: true,
    steps: [
      { action: "focus_mode", params: { name: "Travail", state: "on" } },
      { action: "wifi", params: { state: "on" } },
      { action: "timer", params: { minutes: 25, label: "Pomodoro" } },
      { action: "notify", params: { title: "XA1 Focus", body: "Session 25 min lancée." } },
    ],
  },
  {
    id: "macro-appstore-voice",
    name: "Télécharger une app (App Store + Contrôle vocal)",
    nameEn: "Download App (App Store + Voice Control)",
    icon: "🛍️",
    builtin: true,
    steps: [
      { action: "appstore_search", params: { term: "Telegram" } },
      { action: "wait", params: { seconds: 2 } },
      { action: "voice_control", params: { state: "on" } },
      { action: "speak", params: { text: "Taper Obtenir" } },
      { action: "wait", params: { seconds: 3 } },
      { action: "voice_control", params: { state: "off" } },
    ],
  },
  {
    id: "macro-reply-last",
    name: "Répondre au dernier message / courriel",
    nameEn: "Reply to Last Message / Email",
    icon: "↩️",
    builtin: true,
    steps: [
      { action: "mail_search", params: { query: "non lu" } },
      { action: "sms_reply", params: { to: "dernier", body: "Bien reçu, je te reviens sous peu!" } },
      { action: "email_reply", params: { subject: "dernier", body: "Merci pour votre courriel, je vous reviens rapidement." } },
    ],
  },
];

export type SlashParseResult =
  | { kind: "help"; reply: string }
  | { kind: "web"; query: string }
  | { kind: "actions"; reply: string; actions: IosActionStep[] }
  | { kind: "habit"; reply: string; habit: string; actions: IosActionStep[] }
  | { kind: "macro_list"; reply: string }
  | { kind: "macro_run"; macro: Macro; reply: string }
  | null;

export function parseSlashCommand(
  raw: string,
  locale: Locale,
  macros: readonly Macro[] = DEFAULT_MACROS,
): SlashParseResult {
  const text = raw.trim();
  if (!text.startsWith("/")) return null;
  const spaceIdx = text.indexOf(" ");
  const cmd = (spaceIdx === -1 ? text : text.slice(0, spaceIdx)).toLowerCase();
  const arg = (spaceIdx === -1 ? "" : text.slice(spaceIdx + 1)).trim();
  const fr = locale === "fr";

  if (cmd === "/aide" || cmd === "/help") {
    return {
      kind: "help",
      reply: fr
        ? `Commandes rapides XA1 (${IOS_ACTION_NAMES.length} actions iOS dans le onglet iOS) :
• /web <requête ou url> — Recherche web ou résumé d’un lien dans le chat
• /sms <destinataire> <message> — Envoyer un SMS
• /repondre <message> — Répondre au dernier SMS / courriel
• /rappel <texte> — Ajouter un rappel iOS
• /rdv <titre> — Créer un événement Calendrier
• /note <texte> — Créer une note iOS
• /alarme <HH:MM> [label] — Programmer une alarme
• /timer <minutes> — Lancer un minuteur
• /wifi <on|off> · /bluetooth <on|off>
• /luminosite <0-100> · /volume <0-100>
• /app <nom> — Ouvrir une app iOS
• /appstore <nom> — Télécharger une app (App Store + Contrôle vocal)
• /maps <destination> — Itinéraire Apple Plans
• /habitude <texte> — Apprendre une habitude à XA1
• /macro [nom] — Lister ou lancer une macro programmable`
        : `XA1 Slash Commands (${IOS_ACTION_NAMES.length} iOS actions in iOS tab):
• /web <query or url> — Web search or summarize a link right in chat
• /sms <recipient> <message> — Send an SMS
• /reply <message> — Reply to last SMS / email
• /rappel <text> — Add an iOS reminder
• /rdv <title> — Create a Calendar event
• /note <text> — Create an iOS note
• /alarme <HH:MM> [label] — Set an alarm
• /timer <minutes> — Start a timer
• /wifi <on|off> · /bluetooth <on|off>
• /luminosite <0-100> · /volume <0-100>
• /app <name> — Open an iOS app
• /appstore <name> — Download an app (App Store + Voice Control)
• /maps <destination> — Apple Maps directions
• /habitude <text> — Teach XA1 a personal habit
• /macro [name] — List or run a programmable macro`,
    };
  }

  if (cmd === "/web") {
    return { kind: "web", query: arg || (fr ? "actualités technologie aujourd'hui" : "latest tech news today") };
  }

  if (cmd === "/sms") {
    const parts = arg.split(/\s+/);
    const to = parts[0] || "";
    const body = parts.slice(1).join(" ") || arg;
    return {
      kind: "actions",
      reply: fr ? `Plan SMS prêt pour « ${to || "destinataire"} ».` : `SMS action ready for “${to || "recipient"}”.`,
      actions: [{ action: "sms", params: { to, body } }],
    };
  }

  if (cmd === "/repondre" || cmd === "/répondre" || cmd === "/reply") {
    const body = arg || (fr ? "Bien reçu, je te reviens sous peu!" : "Got it, I'll get back to you shortly!");
    return {
      kind: "actions",
      reply: fr ? "Réponse prête pour le dernier SMS." : "Reply ready for the last SMS.",
      actions: [{ action: "sms_reply", params: { to: "dernier", body } }],
    };
  }

  if (cmd === "/rappel" || cmd === "/reminder") {
    return {
      kind: "actions",
      reply: fr ? `Rappel préparé : « ${arg || "Nouveau rappel"} ».` : `Reminder ready: “${arg || "New reminder"}”.`,
      actions: [{ action: "reminder", params: { title: arg || (fr ? "Rappel XA1" : "XA1 Reminder") } }],
    };
  }

  if (cmd === "/rdv" || cmd === "/calendar") {
    return {
      kind: "actions",
      reply: fr ? `Événement calendrier prêt : « ${arg || "Rendez-vous"} ».` : `Calendar event ready: “${arg || "Meeting"}”.`,
      actions: [{ action: "calendar_event", params: { title: arg || (fr ? "Rendez-vous" : "Event") } }],
    };
  }

  if (cmd === "/note") {
    return {
      kind: "actions",
      reply: fr ? "Note prête à créer sur iOS." : "Note ready to create on iOS.",
      actions: [{ action: "note_create", params: { title: "XA1", body: arg || "" } }],
    };
  }

  if (cmd === "/alarme" || cmd === "/alarm") {
    const match = arg.match(/(\d{1,2}[:h]\d{0,2})/i);
    const time = match ? match[1].replace(/h/i, ":").replace(/:$/, ":00") : "07:00";
    const label = arg.replace(match?.[0] ?? "", "").trim() || "XA1";
    return {
      kind: "actions",
      reply: fr ? `Alarme programmée à ${time} (${label}).` : `Alarm scheduled for ${time} (${label}).`,
      actions: [{ action: "alarm", params: { time, label } }],
    };
  }

  if (cmd === "/timer" || cmd === "/minuteur") {
    const minutes = Math.max(1, parseInt(arg, 10) || 5);
    return {
      kind: "actions",
      reply: fr ? `Minuteur de ${minutes} min prêt.` : `${minutes}-minute timer ready.`,
      actions: [{ action: "timer", params: { minutes } }],
    };
  }

  if (cmd === "/wifi") {
    const state = /off|0|non|desactiv|désactiv/i.test(arg) ? "off" : "on";
    return {
      kind: "actions",
      reply: fr ? `Action Wi-Fi → ${state.toUpperCase()} prête.` : `Wi-Fi → ${state.toUpperCase()} ready.`,
      actions: [{ action: "wifi", params: { state } }],
    };
  }

  if (cmd === "/bluetooth" || cmd === "/bt") {
    const state = /off|0|non|desactiv|désactiv/i.test(arg) ? "off" : "on";
    return {
      kind: "actions",
      reply: fr ? `Action Bluetooth → ${state.toUpperCase()} prête.` : `Bluetooth → ${state.toUpperCase()} ready.`,
      actions: [{ action: "bluetooth", params: { state } }],
    };
  }

  if (cmd === "/luminosite" || cmd === "/luminosité" || cmd === "/brightness") {
    const level = Math.min(100, Math.max(0, parseInt(arg, 10) || 50));
    return {
      kind: "actions",
      reply: fr ? `Luminosité réglée à ${level}%.` : `Brightness set to ${level}%.`,
      actions: [{ action: "brightness", params: { level } }],
    };
  }

  if (cmd === "/volume") {
    const level = Math.min(100, Math.max(0, parseInt(arg, 10) || 50));
    return {
      kind: "actions",
      reply: fr ? `Volume réglé à ${level}%.` : `Volume set to ${level}%.`,
      actions: [{ action: "volume", params: { level } }],
    };
  }

  if (cmd === "/app") {
    const app = arg || "Settings";
    return {
      kind: "actions",
      reply: fr ? `Ouverture de « ${app} » prête.` : `Ready to open “${app}”.`,
      actions: [{ action: "open_app", params: { app } }],
    };
  }

  if (cmd === "/appstore" || cmd === "/telecharger" || cmd === "/download") {
    const term = arg || "Shortcuts";
    return {
      kind: "actions",
      reply: fr
        ? `Séquence App Store + Contrôle vocal prête pour « ${term} » (tu confirmes seulement Face ID si iOS le demande).`
        : `App Store + Voice Control sequence ready for “${term}” (you only confirm Face ID if iOS asks).`,
      actions: [
        { action: "appstore_search", params: { term } },
        { action: "wait", params: { seconds: 2 } },
        { action: "voice_control", params: { state: "on" } },
        { action: "speak", params: { text: fr ? "Taper Obtenir" : "Tap Get" } },
        { action: "wait", params: { seconds: 3 } },
        { action: "voice_control", params: { state: "off" } },
      ],
    };
  }

  if (cmd === "/maps" || cmd === "/plans") {
    const destination = arg || "Montréal";
    return {
      kind: "actions",
      reply: fr ? `Itinéraire Apple Plans vers « ${destination} ».` : `Apple Maps directions to “${destination}”.`,
      actions: [{ action: "maps", params: { destination } }],
    };
  }

  if (cmd === "/habitude" || cmd === "/habit") {
    const habit = arg || (fr ? "Routine personnelle" : "Personal routine");
    return {
      kind: "habit",
      habit,
      reply: fr
        ? `Habitude mémorisée : « ${habit} ». XA1 s’en souviendra dans tes prochaines commandes.`
        : `Habit learned: “${habit}”. XA1 will remember this in future commands.`,
      actions: [{ action: "learn_habit", params: { habit } }],
    };
  }

  if (cmd === "/macro") {
    if (!arg) {
      const list = macros.map((m) => `• ${m.icon} ${fr ? m.name : m.nameEn || m.name} (${m.steps.length} étapes)`).join("\n");
      return {
        kind: "macro_list",
        reply: fr
          ? `Macros disponibles (tape /macro <nom> pour lancer) :\n${list}`
          : `Available macros (type /macro <name> to run):\n${list}`,
      };
    }
    const low = arg.toLowerCase();
    const found = macros.find(
      (m) => m.name.toLowerCase().includes(low) || (m.nameEn && m.nameEn.toLowerCase().includes(low)),
    );
    if (found) {
      return {
        kind: "macro_run",
        macro: found,
        reply: fr
          ? `Macro « ${found.name} » prête (${found.steps.length} étapes).`
          : `Macro “${found.nameEn || found.name}” ready (${found.steps.length} steps).`,
      };
    }
    return {
      kind: "macro_list",
      reply: fr
        ? `Macro « ${arg} » introuvable. Tape /macro pour voir la liste.`
        : `Macro “${arg}” not found. Type /macro to see the list.`,
    };
  }

  return null;
}

export function detectAppStoreDownloadRequest(text: string): string | null {
  const m = text.match(
    /(?:va\s+)?(?:t[eé]l[eé]charge(?:r)?|installe(?:r)?|download|install)\s+(?:l['’]app(?:lication)?\s+|the\s+app\s+)?([a-zA-Z0-9À-ÿ][a-zA-Z0-9À-ÿ ._+\-]{1,40})/i,
  );
  if (!m) return null;
  const term = m[1].replace(/\s+(sur\s+l['’]?app\s*store|on\s+the\s+app\s*store|svp|please).*$/i, "").trim();
  return term.length >= 2 ? term : null;
}
