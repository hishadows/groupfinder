import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GroupFinder · Join WhatsApp groups for rides, rooms, jobs & more",
  description:
    "Browse hundreds of community WhatsApp groups by city and topic: rideshare, accommodation, jobs, students and more. Tap Join to open the invite.",
};

export const viewport: Viewport = { themeColor: "#0f766e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
