import type { Locale } from "./types";
export const XA1_SHORTCUT_NAME = "Sandbox XA1";

export const XA1_SHORTCUT_RECIPE_FR = `Nom du raccourci : Sandbox XA1 (Protocole v2)
Reçoit : Texte JSON (ou lancement direct par Siri / Bouton Action)

MODE 1 — Exécution depuis xa1.ai/app (x-callback-url) :
1. Recevoir l'entrée du raccourci (Texte).
2. Si l'entrée commence par "{" :
   • Obtenir le dictionnaire depuis l'entrée.
   • Répéter avec chaque élément dans "steps" :
     - action = "wifi" → Régler le Wi-Fi (params.state)
     - action = "bluetooth" → Régler le Bluetooth (params.state)
     - action = "airplane" → Mode avion (params.state)
     - action = "low_power" → Mode économie d'énergie (params.state)
     - action = "flashlight" → Lampe torche (params.state)
     - action = "brightness" → Régler la luminosité (params.level / 100)
     - action = "volume" → Régler le volume (params.level / 100)
     - action = "dnd" / "focus_mode" → Régler Concentration
     - action = "alarm" → Ajouter une alarme (params.time, params.label)
     - action = "timer" → Démarrer un minuteur (params.minutes)
     - action = "sms" / "sms_reply" / "email" / "email_reply" / "mail_search" / "call" / "whatsapp" → Envoyer / Répondre / Chercher courriels
     - action = "reminder" / "calendar_event" / "note_create" → Créer l'élément
     - action = "open_app" → Ouvrir l'app (params.app)
     - action = "appstore_search" → Ouvrir l'URL itms-apps://search.itunes.apple.com/WebObjects/MZSearch.woa/wa/search?media=software&term=params.term
     - action = "voice_control" → Régler Contrôle vocal (params.state : on/off) — ex. séquence App Store → wait 2s → voice_control on → speak "Taper Obtenir" → wait 3s → voice_control off (tu confirmes seulement Face ID si demandé par iOS)
     - action = "open_url" / "maps" / "home_scene" / "run_shortcut" / "speak" / "notify" / "wait" / "webhook"
   • Fin de la boucle → x-callback-url revient automatiquement dans xa1.ai/app.

MODE 2 — Siri / Bouton Action / Capture d'écran (Pont API 2-voies) :
1. Si aucune entrée : Dicter le texte (ou Prendre une capture d'écran + Encoder en Base64).
2. Obtenir le contenu de l'URL : https://xa1.ai/api/shortcut
   • Méthode : POST · JSON : { "prompt": Texte, "locale": "fr", "image": "data:image/jpeg;base64,..." (optionnel) }
3. Lire à voix haute la clé "speak" de la réponse JSON.
4. Exécuter chaque étape de la clé "actions" (même boucle que Mode 1).

MODE 3 — File arrière-plan (Automatisation « Exécuter immédiatement ») :
1. Déclencheur : Automatisation personnelle iOS réglée sur « Exécuter immédiatement ».
2. Obtenir le contenu de l'URL : https://xa1.ai/api/queue?device=<ton identifiant> (affiché dans l'onglet iOS).
3. Obtenir le dictionnaire depuis le contenu, puis la valeur « steps ».
4. Répéter avec chaque élément dans « steps » : exécuter l'action comme au Mode 1.
5. La file est dépilée à la lecture (vide = rien à faire).`;

export const XA1_SHORTCUT_RECIPE_EN = `Shortcut name: Sandbox XA1 (Protocol v2)
Receives: JSON Text (or direct launch via Siri / Action Button)

MODE 1 — Run from xa1.ai/app (x-callback-url):
1. Receive Shortcut Input (Text).
2. If input starts with "{":
   • Get Dictionary from Input.
   • Repeat with each item in "steps":
     - action = "wifi" → Set Wi-Fi (params.state)
     - action = "bluetooth" → Set Bluetooth (params.state)
     - action = "airplane" / "low_power" / "flashlight" → Toggle setting
     - action = "brightness" / "volume" → Set level (params.level / 100)
     - action = "dnd" / "focus_mode" → Set Focus
     - action = "alarm" / "timer" → Create alarm / Start timer
     - action = "sms" / "sms_reply" / "email" / "email_reply" / "mail_search" / "call" / "whatsapp" → Message / Reply / Search Mail
     - action = "reminder" / "calendar_event" / "note_create" → Create item
     - action = "open_app" → Open App (params.app)
     - action = "appstore_search" → Open URL itms-apps://search.itunes.apple.com/WebObjects/MZSearch.woa/wa/search?media=software&term=params.term
     - action = "voice_control" → Set Voice Control (params.state: on/off) — e.g. App Store → wait 2s → voice_control on → speak "Tap Get" → wait 3s → voice_control off (you only confirm Face ID if iOS asks)
     - action = "open_url" / "maps" / "home_scene" / "run_shortcut" / "speak" / "notify" / "wait" / "webhook"
   • End Repeat → x-callback-url automatically returns to xa1.ai/app.

MODE 2 — Siri / Action Button / Screenshot (2-way API Bridge):
1. If no input: Dictate Text (or Take Screenshot + Base64 Encode).
2. Get Contents of URL: https://xa1.ai/api/shortcut
   • Method: POST · JSON: { "prompt": Text, "locale": "en", "image": "data:image/jpeg;base64,..." (optional) }
3. Speak the "speak" field from the JSON response.
4. Execute every step in the "actions" array (same loop as Mode 1).

MODE 3 — Background queue ("Run Immediately" automation):
1. Trigger: an iOS Personal Automation set to "Run Immediately".
2. Get Contents of URL: https://xa1.ai/api/queue?device=<your id> (shown in the iOS tab).
3. Get Dictionary from contents, then the "steps" value.
4. Repeat with Each item in "steps": run the action as in Mode 1.
5. The queue is dequeued when read (empty = nothing to do).`;

export function xa1ShortcutRecipe(locale: Locale): string {
  return locale === "fr" ? XA1_SHORTCUT_RECIPE_FR : XA1_SHORTCUT_RECIPE_EN;
}
