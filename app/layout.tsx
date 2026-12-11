import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", weight: ["600", "700", "800"] });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

const SITE = "https://groups.pathfynder.ca";
const SHARE_TITLE = "groups · Find groups you need";
const SHARE_TEXT = "Find groups you need. WhatsApp, Facebook and Telegram groups for rides, rooms, jobs and student life, by city.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "groups · WhatsApp, Facebook & Telegram groups",
  description:
    "1,500+ community WhatsApp, Facebook and Telegram groups for rides, rooms, jobs and students, sorted by city and vibe. Tap join.",
  alternates: { canonical: "/" },
  applicationName: "groups",
  appleWebApp: { capable: true, title: "groups", statusBarStyle: "default" },
  openGraph: {
    type: "website",
    url: SITE,
    siteName: "groups",
    title: SHARE_TITLE,
    description: SHARE_TEXT,
    locale: "en_CA",
  },
  twitter: {
    card: "summary_large_image",
    title: SHARE_TITLE,
    description: SHARE_TEXT,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F4EF" },
    { media: "(prefers-color-scheme: dark)", color: "#0E0E10" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
