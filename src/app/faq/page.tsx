"use client";

import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { useLocale } from "@/components/site/locale-provider";
import { t } from "@/lib/i18n";

const FAQS = {
  en: [
    {
      q: "What is XA1?",
      a: "XA1 is an iOS-first personal AI agent team. You message bots like colleagues. They open native iOS apps, draft work, keep a desk running, and only come back when something needs your approval.",
    },
    {
      q: "How is this different from a chatbot?",
      a: "A chatbot answers. XA1 acts. The iOS bot opens Maps, Messages, Mail, Notes, Calendar and Shortcuts. Comms drafts and waits. Chief delegates. The desk keeps jobs when you lock the phone.",
    },
    {
      q: "Where does my data live?",
      a: "Chats, memory, jobs and settings stay in your browser localStorage. XA1 does not store your history on our servers. Optional cloud inference is stateless.",
    },
    {
      q: "How does the iOS shortcut work?",
      a: "Install the official XA1 iOS shortcut. It can pass screenshots, clipboard, and system state into the agent, then run the action the agent returns — still on your device.",
    },
    {
      q: "Is XA1 affiliated with xAI, Grok, or Apple?",
      a: "No. XA1 is an independent product. The name means eXtensible Agent 1. Apple, iOS and Shortcuts are trademarks of their owners.",
    },
    {
      q: "How do free decentralized RDP desks work?",
      a: "The agent or you create a desk code. Option 1: peer-to-peer WebRTC (your screen, Cloudflare STUN, no VPS). Option 2: a standard .rdp file to YOUR Windows PC on LAN. Option 3: a free cloudflared quick tunnel from your machine. Nobody rents a cloud desktop.",
    },
    {
      q: "Is the AI free and uncensored?",
      a: "Yes. XA1 routes today’s top free model (Llama 4 / 3.3, DeepSeek, Qwen) with no moral lecture. It still refuses child sexual content, help planning violent crime, and WMD. Adult and controversial questions are answered.",
    },
    {
      q: "Can it edit tables like on iOS?",
      a: "Yes. Ask for a sheet or open Files. Tap cells like Numbers. The agent can create tables, set A1 = 40, and add rows from chat.",
    },
  ],
  fr: [
    {
      q: "Qu’est-ce que XA1 ?",
      a: "XA1 est une équipe d’agents IA personnelle pensée pour iOS. Tu écris à des bots comme à des collègues. Ils ouvrent les apps iOS, préparent le travail, gardent un bureau allumé, et reviennent seulement pour un OK.",
    },
    {
      q: "En quoi ce n’est pas un chatbot ?",
      a: "Un chatbot répond. XA1 agit. Le bot iOS ouvre Plans, Messages, Mail, Notes, Calendrier et Raccourcis. Comms rédige et attend. Le Chef délègue. Le bureau garde les jobs quand tu verrouilles le téléphone.",
    },
    {
      q: "Où vivent mes données ?",
      a: "Chats, mémoire, jobs et réglages restent dans le localStorage du navigateur. XA1 ne stocke pas ton historique sur nos serveurs. L’inférence cloud optionnelle est sans état.",
    },
    {
      q: "Comment marche le raccourci iOS ?",
      a: "Installe le raccourci officiel XA1. Il peut envoyer capture, presse-papiers et état système à l’agent, puis exécuter l’action renvoyée — toujours sur ton appareil.",
    },
    {
      q: "XA1 est-il lié à xAI, Grok ou Apple ?",
      a: "Non. XA1 est un produit indépendant. Le nom signifie eXtensible Agent 1. Apple, iOS et Raccourcis sont des marques de leurs propriétaires.",
    },
    {
      q: "Comment marchent les bureaux RDP gratuits et décentralisés ?",
      a: "Toi ou l’agent créez un code. 1) Mesh WebRTC pair-à-pair (ton écran, STUN Cloudflare, pas de VPS). 2) Fichier .rdp standard vers TON PC Windows en local. 3) Tunnel cloudflared gratuit depuis ta machine. Personne ne loue un bureau cloud.",
    },
    {
      q: "L’IA est-elle gratuite et sans censure ?",
      a: "Oui. XA1 route le meilleur modèle gratuit du jour (Llama 4 / 3.3, DeepSeek, Qwen), sans leçon de morale. Il refuse seulement le contenu sexuel impliquant des mineurs, l’aide à un crime violent, et les armes de destruction massive. Le reste, y compris adulte et controversé, est répondu.",
    },
    {
      q: "Il peut éditer des tableaux comme sur iOS ?",
      a: "Oui. Demande un tableau ou ouvre Fichiers. Touche les cellules comme Numbers. L’agent crée la grille, peut faire A1 = 40, et ajouter des lignes depuis le chat.",
    },
  ],
};

export default function FaqPage() {
  const { locale } = useLocale();
  const items = (FAQS as unknown as Record<string, { q: string; a: string }[]>)[locale] ?? FAQS.en;

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl space-y-8 px-5 py-16">
        <h1 className="text-5xl font-semibold tracking-tight">{t(locale, "faqTitle")}</h1>
        <p className="text-lg text-white/60">{t(locale, "faqSub")}</p>
        <div className="space-y-4">
          {items.map((item) => (
            <article key={item.q} className="rounded-3xl border border-white/10 p-6">
              <h2 className="text-xl font-semibold">{item.q}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{item.a}</p>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
