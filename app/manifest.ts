import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "groups · Find groups you need",
    short_name: "groups",
    description: "WhatsApp, Facebook and Telegram groups for rides, rooms, jobs and student life.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F4EF",
    theme_color: "#D7FF3A",
    icons: [
      { src: "/app-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icon/512-maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
