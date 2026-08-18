import type { Metadata, Viewport } from "next";
import { LocaleProvider } from "@/components/site/locale-provider";
import { COPY } from "@/lib/i18n";
import { SITE_URL } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: COPY.en.metaTitle,
  description: COPY.en.metaDescription,
  applicationName: "XA1",
  appleWebApp: {
    capable: true,
    title: "XA1",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: COPY.en.metaTitle,
    description: COPY.en.metaDescription,
    url: SITE_URL,
    siteName: "XA1",
    type: "website",
    images: [{ url: "/media/hero-still-a.jpg" }],
  },
  twitter: {
    card: "summary_large_image",
    title: COPY.en.metaTitle,
    description: COPY.en.metaDescription,
    images: ["/media/hero-still-a.jpg"],
  },
  icons: {
    icon: "/media/app-icon.png",
    apple: "/media/app-icon.png",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap"
        />
      </head>
      <body>
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
