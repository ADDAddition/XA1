export const XA1_SHORTCUT_NAME = "Sandbox XA1";

export const XA1_SHORTCUT_RECIPE_FR = `Nom du raccourci : Sandbox XA1
Reçoit : Texte

1. Recevoir le texte (entrée du raccourci)
2. Si le texte contient « sms » ou « message »
     → Envoyer le message (tu confirmes)
3. Si le texte contient « appelle » ou « tel »
     → Appeler (tu confirmes)
4. Si le texte contient « rappel »
     → Ajouter un rappel
5. Si le texte contient « mail »
     → Ouvrir Mail avec le brouillon
6. Sinon
     → Ouvrir l’URL renvoyée par XA1

Une page web ne peut pas piloter l’iPhone en silence.
Ce raccourci, c’est le vrai contrôle : tu l’actives une fois, XA1 ouvre shortcuts://`;

export const XA1_SHORTCUT_RECIPE_EN = `Shortcut name: Sandbox XA1
Receives: Text

1. Get the text (shortcut input)
2. If it contains “sms” or “message”
     → Send Message (you confirm)
3. If it contains “call” or “tel”
     → Call (you confirm)
4. If it contains “remind”
     → Add a reminder
5. If it contains “mail”
     → Open Mail with the draft
6. Otherwise
     → Open the URL XA1 returned

A web page cannot drive the iPhone in silence.
This shortcut is the real control: you create it once, XA1 opens shortcuts://`;

export function xa1ShortcutRecipe(locale: "en" | "fr"): string {
  return locale === "fr" ? XA1_SHORTCUT_RECIPE_FR : XA1_SHORTCUT_RECIPE_EN;
}
