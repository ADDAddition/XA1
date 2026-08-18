import { LandingPage } from "@/components/site/landing";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <SiteHeader />
      <LandingPage />
      <SiteFooter />
    </div>
  );
}
