"use client";

import Link from "next/link";
import { IPHONE_SHORTCUT_URL, IPHONE_SHORTCUT_NAME, STRIPE_CHECKOUT_URL } from "@/lib/constants";
import { useLocale } from "./locale-provider";
import { StarfieldCanvas } from "@/components/workspace/starfield-canvas";
import { XA1_SKILLS } from "@/lib/skills";

const HOME = {
  fr: {
    kicker: "Agent IA pour iOS",
    title: "Ton agent IA.",
    title2: "Dans le chat et sur ton iOS.",
    sub: "Discute avec une vraie IA, fais-lui lire le web ou analyser tes images et tes fichiers, puis lance 87 actions iOS avec le raccourci Sandbox XA1.",
    cta: "Ouvrir l’agent",
    shortcut: "Raccourci Sandbox XA1",
    note: "Gratuit · Directement dans ton navigateur, sans compte",
    featuresKicker: "Fonctions",
    featuresTitle: "Ce que XA1 fait vraiment",
    featuresSub: "Six fonctions déjà en ligne sur xa1.ai.",
    features: [
      {
        tag: "Llama 4 Scout",
        title: "Agent IA multi-tours",
        body: "Une vraie conversation qui garde le fil d’un message à l’autre. L’IA répond, rédige, résume et prépare des plans d’actions.",
      },
      {
        tag: "/web",
        title: "Navigation et lecture web",
        body: "Cherche sur le web ou fais résumer une page, directement dans le chat, avec /web suivi d’une requête ou d’un lien.",
      },
      {
        tag: "Vision",
        title: "Vision IA et analyse de fichiers",
        body: "Envoie une image pour qu’elle soit décrite et analysée, ou un fichier texte ou CSV pour en tirer l’essentiel.",
      },
      {
        tag: IPHONE_SHORTCUT_NAME,
        title: "87 actions iOS programmables",
        body: "Messages, Mail, Plans, Rappels, App Store et plus, classés en 9 catégories. Enchaîne-les avec des macros, ou lance-les depuis Siri et le bouton Action grâce au pont /api/shortcut.",
      },
      {
        tag: "Flux",
        title: "Génération d’images",
        body: "Décris une image et XA1 la crée avec le modèle Flux, sans quitter la conversation.",
      },
      {
        tag: "/api/desk",
        title: "Partage d’écran",
        body: "Crée une session avec un code, partage ton écran en pair-à-pair et laisse l’autre personne la rejoindre avec ce code.",
      },
    ],
    stepsKicker: "Sur iOS",
    stepsTitle: "87 actions, lancées depuis le chat",
    stepsSub:
      "XA1 prépare l’action et l’affiche dans une carte. Tu confirmes, et le raccourci Sandbox XA1 l’exécute sur ton iOS.",
    steps: [
      ["Installe le raccourci", "Ajoute « Sandbox XA1 » depuis iCloud, une seule fois."],
      ["Demande en langage naturel", "Écris par exemple « Rappelle-moi d’appeler maman à 18 h » ou utilise une commande comme /rappel."],
      ["Confirme la carte", "Touche Exécuter. iOS te demande seulement de confirmer quand c’est nécessaire, par exemple avant un envoi."],
    ],
    macrosLabel: "Macros prêtes à l’emploi",
    macros: ["Mode Nuit", "Départ Auto", "Focus Travail", "Télécharger une app", "Répondre au dernier message"],
    commandsLabel: "Commandes",
    install: "Installer Sandbox XA1",
    openApp: "Ouvrir l’agent",
    chatUser: "Rappelle-moi d’appeler maman à 18 h",
    chatBot: "Je prépare le rappel pour 18 h. Confirme sur la carte pour l’ajouter.",
    chatCard: "Créer un rappel",
    chatCardSub: "Appeler maman · 18 h 00",
    chatRun: "Exécuter",
    bottomTitle: "Prêt à essayer ?",
    bottomSub: "Ouvre l’agent dans ton navigateur, sur iOS comme sur ordinateur.",
    pro: "XA1 Pro · 4,50 $/mois (optionnel)",
  },
  en: {
    kicker: "AI agent for iOS",
    title: "Your AI agent.",
    title2: "In the chat and on your iOS.",
    sub: "Talk to a real AI, have it read the web or analyse your images and files, then run 87 iOS actions with the Sandbox XA1 shortcut.",
    cta: "Open Agent",
    shortcut: "Sandbox XA1 shortcut",
    note: "Free · Right in your browser, no account needed",
    featuresKicker: "Features",
    featuresTitle: "What XA1 actually does",
    featuresSub: "Six features already live on xa1.ai.",
    features: [
      {
        tag: "Llama 4 Scout",
        title: "Multi-turn AI agent",
        body: "A real conversation that keeps context from one message to the next. The AI answers, writes, summarises and prepares action plans.",
      },
      {
        tag: "/web",
        title: "Web browsing and reading",
        body: "Search the web or summarise a page right in the chat with /web followed by a query or a link.",
      },
      {
        tag: "Vision",
        title: "AI vision and file analysis",
        body: "Send an image to have it described and analysed, or a text or CSV file to pull out what matters.",
      },
      {
        tag: IPHONE_SHORTCUT_NAME,
        title: "87 programmable iOS actions",
        body: "Messages, Mail, Maps, Reminders, App Store and more, grouped into 9 categories. Chain them with macros, or trigger them from Siri and the Action Button through the /api/shortcut bridge.",
      },
      {
        tag: "Flux",
        title: "Image generation",
        body: "Describe an image and XA1 creates it with the Flux model, without leaving the conversation.",
      },
      {
        tag: "/api/desk",
        title: "Screen sharing",
        body: "Create a session with a code, share your screen peer-to-peer, and let the other person join with that code.",
      },
    ],
    stepsKicker: "On iOS",
    stepsTitle: "87 actions, started from the chat",
    stepsSub:
      "XA1 prepares the action and shows it on a card. You confirm, and the Sandbox XA1 shortcut runs it on your iOS.",
    steps: [
      ["Install the shortcut", "Add “Sandbox XA1” from iCloud, just once."],
      ["Ask in plain language", "For example, type “Remind me to call Mom at 6 PM” or use a command such as /reminder."],
      ["Confirm the card", "Tap Run. iOS only asks you to confirm when needed, for example before sending."],
    ],
    macrosLabel: "Ready-made macros",
    macros: ["Night Mode", "Drive Mode", "Work Focus", "Download an app", "Reply to last message"],
    commandsLabel: "Commands",
    install: "Install Sandbox XA1",
    openApp: "Open Agent",
    chatUser: "Remind me to call Mom at 6 PM",
    chatBot: "I’ll set the reminder for 6 PM. Confirm on the card to add it.",
    chatCard: "Create a reminder",
    chatCardSub: "Call Mom · 6:00 PM",
    chatRun: "Run",
    bottomTitle: "Ready to try it?",
    bottomSub: "Open the agent in your browser, on iOS or on desktop.",
    pro: "XA1 Pro · $4.50/month (optional)",
  },
} as const;

const COMMANDS = {
  fr: ["/web", "/sms", "/rappel", "/rdv", "/note", "/timer", "/appstore", "/maps", "/macro"],
  en: ["/web", "/sms", "/reply", "/reminder", "/calendar", "/note", "/timer", "/appstore", "/maps", "/macro"],
} as const;

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LandingPage() {
  const { locale } = useLocale();
  const c = (HOME as unknown as Record<string, (typeof HOME)["en"]>)[locale] ?? HOME.en;

  return (
    <main className="home relative overflow-x-clip bg-black">
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <StarfieldCanvas />
      </div>
      <div className="home-glow pointer-events-none absolute inset-x-0 top-0 z-0 h-[520px]" aria-hidden="true" />

      {/* Hero */}
      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:pt-16 md:grid-cols-[1.1fr_0.9fr] md:gap-16 md:pb-24 md:pt-24">
        <div className="min-w-0">
          <img
            src="/media/xa1-logo.png"
            alt="XA1"
            width={89}
            height={72}
            className="mb-6 h-[60px] w-auto select-none sm:h-[72px]"
            draggable={false}
          />
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[13px] font-medium text-white/70 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#30d158]" />
            {c.kicker}
          </div>
          <h1 className="section-header mt-5 text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-5xl md:text-[60px]">
            {c.title}
            <br />
            <span className="text-white/55">{c.title2}</span>
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/65 md:text-lg">{c.sub}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/app"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-black transition hover:bg-white/90"
            >
              {c.cta}
              <ArrowIcon />
            </Link>
            <a
              href={IPHONE_SHORTCUT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 text-[15px] font-medium text-white transition hover:bg-white/[0.08]"
            >
              <DownloadIcon />
              {c.shortcut}
            </a>
          </div>
          <p className="mt-5 text-[13px] text-white/45">{c.note}</p>
        </div>

        {/* Chat preview */}
        <div className="min-w-0 md:justify-self-end">
          <div className="mx-auto w-full max-w-[350px] rounded-[36px] border border-white/[0.12] bg-[#0a0a0c]/90 p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-md">
            <div className="rounded-[28px] border border-white/[0.06] bg-black/80 px-4 pb-4 pt-5">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img src="/media/xa1-logo.png" alt="XA1" width={30} height={24} className="h-6 w-auto" />
                </div>
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-white/55">Llama 4 Scout</span>
              </div>
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#2c2c31] px-3.5 py-2.5 text-[14px] leading-snug text-white">
                  {c.chatUser}
                </div>
              </div>
              <div className="mt-3 flex justify-start">
                <div className="max-w-[90%] text-[14px] leading-relaxed text-white/80">{c.chatBot}</div>
              </div>
              <div className="mt-3 rounded-2xl border border-white/10 bg-[#111113] p-3.5">
                <div className="text-[11px] font-medium uppercase tracking-wider text-white/45">{IPHONE_SHORTCUT_NAME}</div>
                <div className="mt-1 text-[15px] font-semibold text-white">{c.chatCard}</div>
                <div className="text-[13px] text-white/55">{c.chatCardSub}</div>
                <div className="mt-3 inline-flex h-9 items-center rounded-full bg-white px-4 text-[13px] font-semibold text-black">
                  {c.chatRun}
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-full border border-white/10 bg-[#111113] px-4 py-2.5 text-[13px] text-white/35">
                <span className="flex-1">…</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-black">
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M8 13V3M4 7l4-4 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-16 md:py-24">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-white/45">{c.featuresKicker}</p>
          <h2 className="section-header mt-3 text-[30px] font-semibold tracking-[-0.03em] text-white md:text-[40px]">
            {c.featuresTitle}
          </h2>
          <p className="mt-3 text-[16px] text-white/55">{c.featuresSub}</p>
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
          {c.features.map((f) => (
            <article key={f.title} className="rounded-3xl border border-white/[0.08] bg-[#0b0b0d]/85 p-6 backdrop-blur-sm transition hover:border-white/[0.16]">
              <span className="inline-flex rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[12px] text-white/60">
                {f.tag}
              </span>
              <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.01em] text-white">{f.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-white/60">{f.body}</p>
            </article>
          ))}
        </div>
      </section>


      {/* Tools & Skills */}
      <section id="tools" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-16 md:py-24">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-white/45">
            {locale === "fr" ? "Outils & Skills" : "Tools & Skills"}
          </p>
          <h2 className="section-header mt-3 text-[30px] font-semibold tracking-[-0.03em] text-white md:text-[40px]">
            {locale === "fr" ? XA1_SKILLS.length + " modules actifs, prêts à l’emploi" : XA1_SKILLS.length + " active modules, ready to use"}
          </h2>
          <p className="mt-3 text-[16px] text-white/55">
            {locale === "fr"
              ? "L’agent choisit lui-même l’outil adapté à ta demande. Tu peux aussi les voir dans /app, bouton « Outils »."
              : "The agent picks the right tool for your request. You can also see them in /app, under “Tools”."}
          </p>
        </div>
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
          {XA1_SKILLS.map((skill) => (
            <li key={skill.id} className="rounded-3xl border border-white/[0.08] bg-[#0b0b0d]/85 p-5 backdrop-blur-sm transition hover:border-white/[0.16]">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-[16px]" aria-hidden="true">
                  {skill.icon}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[12px] text-white/50">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#30d158]" />
                  {locale === "fr" ? "Actif" : "Active"}
                </span>
              </div>
              <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.01em] text-white">
                {locale === "fr" ? skill.name.fr : skill.name.en}
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-white/60">
                {locale === "fr" ? skill.detail.fr : skill.detail.en}
              </p>
              <p className="mt-3 truncate font-mono text-[11px] text-white/35">{skill.endpoint}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* iOS actions */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 py-16 md:py-24">
        <div className="rounded-[32px] border border-white/[0.08] bg-[#0b0b0d]/85 p-6 backdrop-blur-sm sm:p-10 md:p-14">
          <div className="grid gap-10 md:grid-cols-[1fr_1fr] md:gap-16">
            <div className="min-w-0">
              <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-white/45">{c.stepsKicker}</p>
              <h2 className="section-header mt-3 text-[30px] font-semibold tracking-[-0.03em] text-white md:text-[40px]">
                {c.stepsTitle}
              </h2>
              <p className="mt-4 text-[16px] leading-relaxed text-white/60">{c.stepsSub}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <a
                  href={IPHONE_SHORTCUT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-black transition hover:bg-white/90"
                >
                  <DownloadIcon />
                  {c.install}
                </a>
                <Link
                  href="/app"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-[15px] font-medium text-white transition hover:bg-white/[0.06]"
                >
                  {c.openApp}
                </Link>
              </div>
            </div>
            <ol className="min-w-0 space-y-6">
              {c.steps.map(([title, body], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-[13px] font-semibold text-white/80">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[16px] font-semibold text-white">{title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-white/60">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-10 grid gap-6 border-t border-white/[0.08] pt-8 md:grid-cols-2">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-white/45">{c.macrosLabel}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {c.macros.map((m) => (
                  <span key={m} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[13px] text-white/75">
                    {m}
                  </span>
                ))}
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-white/45">{c.commandsLabel}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(COMMANDS as unknown as Record<string, readonly string[]>)[locale] ?? COMMANDS.en.map((m) => (
                  <span key={m} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[13px] text-white/75">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-20 pt-8 text-center md:pb-28">
        <h2 className="section-header text-[30px] font-semibold tracking-[-0.03em] text-white md:text-[40px]">{c.bottomTitle}</h2>
        <p className="mx-auto mt-3 max-w-md text-[16px] text-white/55">{c.bottomSub}</p>
        <Link
          href="/app"
          className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-[15px] font-semibold text-black transition hover:bg-white/90"
        >
          {c.cta}
          <ArrowIcon />
        </Link>
        <p className="mt-6 text-[13px]">
          <a href={STRIPE_CHECKOUT_URL} className="text-white/40 underline-offset-4 hover:text-white/70 hover:underline">
            {c.pro}
          </a>
        </p>
      </section>
    </main>
  );
}
