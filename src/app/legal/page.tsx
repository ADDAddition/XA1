"use client";

import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { useLocale } from "@/components/site/locale-provider";
import { t } from "@/lib/i18n";

export default function LegalPage() {
  const { locale } = useLocale();
  const fr = locale === "fr";

  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl space-y-8 px-5 py-16">
        <h1 className="text-5xl font-semibold tracking-tight">{t(locale, "legalTitle")}</h1>
        <div className="rounded-3xl border border-red-500/25 bg-red-500/10 p-6">
          <h2 className="text-lg font-semibold text-red-300">
            {fr ? "Marques et affiliation" : "Trademark & affiliation"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/75">
            {fr
              ? "XA1 est une plateforme d’agent IA personnelle indépendante. XA1 n’est affilié, ni soutenu, ni sponsorisé par xAI, Tesla, SpaceX, Apple, ou toute entité fondée ou détenue par Elon Musk."
              : "XA1 is an independent personal AI agent platform. XA1 is not affiliated with, endorsed by, or sponsored by xAI, Tesla, SpaceX, Apple, or any entity founded or owned by Elon Musk."}
          </p>
          <p className="mt-2 text-xs text-white/45">
            {fr
              ? "Toute ressemblance de nom est fortuite. XA1 signifie eXtensible Agent 1."
              : "Any resemblance in name is coincidental. XA1 means eXtensible Agent 1."}
          </p>
        </div>
        <section className="space-y-3 text-sm text-white/65">
          <h3 className="text-xl font-semibold text-white">
            {fr ? "1. Propriété intellectuelle" : "1. Intellectual property"}
          </h3>
          <p>
            {fr
              ? "Les noms, logos et marques cités appartiennent à leurs propriétaires. Ils ne sponsorisent pas XA1."
              : "Product names, logos and trademarks belong to their owners. They do not sponsor XA1."}
          </p>
          <h3 className="text-xl font-semibold text-white">{fr ? "2. Conditions" : "2. Terms"}</h3>
          <p>
            {fr
              ? "XA1 est fourni « tel quel ». En connectant le raccourci iPhone ou un pont local, tu autorises l’agent à proposer des actions sur tes apps. Tu restes responsable des envois et des ouvertures d’apps."
              : "XA1 is provided as is. Connecting the iPhone shortcut or a local bridge lets the agent propose actions in your apps. You remain responsible for sends and app opens."}
          </p>
          <h3 className="text-xl font-semibold text-white">{fr ? "3. Confidentialité" : "3. Privacy"}</h3>
          <p>
            {fr
              ? "Historique, mémoire et clés restent dans le navigateur. Les exécutions locales tournent sur ton matériel."
              : "History, memory and keys stay in the browser. Local executions run on your hardware."}
          </p>
          <h3 className="text-xl font-semibold text-white">
            {fr ? "4. Agent sans censure" : "4. Uncensored agent"}
          </h3>
          <p>
            {fr
              ? "XA1 répond aux questions adultes et controversées. Il refuse le contenu sexuel impliquant des mineurs, l’aide à planifier un crime violent, et les armes de destruction massive."
              : "XA1 answers adult and controversial questions. It refuses child sexual content, help planning violent crime, and weapons of mass destruction."}
          </p>
          <h3 className="text-xl font-semibold text-white">
            {fr ? "5. Responsabilité" : "5. Liability"}
          </h3>
          <p>
            {fr
              ? "XA1 n’est pas responsable des dommages liés à l’usage de la plateforme ou des actions générées par le modèle."
              : "XA1 is not liable for damages arising from use of the platform or model-generated actions."}
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
