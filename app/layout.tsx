import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter, Space_Grotesk, JetBrains_Mono, Instrument_Serif, Montserrat } from "next/font/google";
import SmoothScroll from "../components/SmoothScroll";
import CursorReticle from "../components/CursorReticle";
import MemProbe from "../components/MemProbe";
import { Analytics } from "@vercel/analytics/next";
import { readSiteSettings } from "../lib/site-settings-store";
import { readSiteContent } from "../lib/site-content-store";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import "./evolution.css";

// Metadata is read from the local CMS settings file so admin edits are reflected
// in the HTML head. Local JSON storage is intended for this self-hosted setup.
export const dynamic = "force-dynamic";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains",
  weight: ["400", "500", "600"],
});

const montserrat = Montserrat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat",
  weight: ["700"],
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-instrument",
  weight: "400",
  style: ["normal", "italic"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await readSiteSettings();
  const metadataBase = new URL(settings.siteUrl);
  const openGraphImages = settings.ogImage ? [settings.ogImage] : undefined;
  const twitterImages = settings.twitterImage ? [settings.twitterImage] : undefined;

  return {
    metadataBase,
    alternates: { canonical: settings.canonicalUrl },
    title: { default: settings.pageTitle, template: settings.titleTemplate },
    description: settings.metaDescription,
    keywords: settings.keywords,
    icons: {
      ...(settings.faviconPath ? { icon: settings.faviconPath } : {}),
      ...(settings.appleIconPath ? { apple: settings.appleIconPath } : {}),
    },
    robots: {
      index: settings.robotsIndex,
      follow: settings.robotsFollow,
      googleBot: {
        index: settings.robotsIndex,
        follow: settings.robotsFollow,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      title: settings.ogTitle,
      description: settings.ogDescription,
      type: "website",
      url: settings.canonicalUrl,
      siteName: settings.siteName,
      ...(openGraphImages ? { images: openGraphImages } : {}),
    },
    twitter: {
      card: settings.twitterCard,
      title: settings.twitterTitle,
      description: settings.twitterDescription,
      ...(twitterImages ? { images: twitterImages } : {}),
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0D0B09",
  colorScheme: "dark",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, siteContent] = await Promise.all([readSiteSettings(), readSiteContent()]);
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} ${instrumentSerif.variable} ${montserrat.variable}`}
    >
      <head>
        {/* The immersive laptop only mounts on a desktop pointer with a wide viewport.
            Media-gated preloads keep its model and textures off mobile networks. */}
        <link
          rel="preload"
          href="/assets/hardware_laptop.glb"
          as="fetch"
          crossOrigin="anonymous"
          media="(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
        />
        <link
          rel="preload"
          href="/assets/textures/bg.jpg"
          as="image"
          crossOrigin="anonymous"
          media="(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
        />
        <link
          rel="preload"
          href="/assets/textures/Mac Keyboard.jpg"
          as="image"
          crossOrigin="anonymous"
          media="(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
        />
      </head>
      <body>
        <Script id="scroll-restoration" strategy="beforeInteractive">
          {`history.scrollRestoration = "manual";
if (!location.hash) window.scrollTo(0, 0);`}
        </Script>
        {/* Film-grain noise overlay — fixed, pointer-events-none, adds physical texture */}
        <div className="grain-overlay" aria-hidden="true" />
        {/* Person structured data for name-search rich results */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: settings.schemaName || siteContent.profile.fullName,
              url: settings.siteUrl,
              jobTitle: settings.schemaJobTitle || siteContent.profile.role,
              address: {
                "@type": "PostalAddress",
                addressLocality: settings.schemaLocation,
                addressCountry: "IN",
              },
              sameAs: [settings.githubUrl, settings.linkedinUrl].filter(Boolean),
            }).replace(/</g, "\\u003c"),
          }}
        />
        <SmoothScroll>{children}</SmoothScroll>
        {/* Detection-reticle cursor — body-level sibling so position:fixed is
            never trapped inside a transformed ancestor. Renders null on
            touch / reduced-motion. */}
        <CursorReticle />
        {/* Temporary OOM-investigation HUD — renders nothing without ?memprobe */}
        <MemProbe />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
