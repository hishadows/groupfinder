import { ImageResponse } from "next/og";
import { loadDisplayFont } from "@/lib/ogFont";

export const alt = "groups · Find groups you need";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TEXT = "groupsFind  you need.WhatsApp·Facebook·Telegramgroups.pathfynder.ca";

export default async function Image() {
  const font = await loadDisplayFont(TEXT);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F6F4EF",
          padding: "72px 84px",
          fontFamily: font ? "Bricolage" : "sans-serif",
          color: "#111113",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <span style={{ fontSize: 150, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 1 }}>groups</span>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 44,
              background: "#D7FF3A",
              border: "7px solid #111113",
              marginLeft: 10,
              marginBottom: 14,
            }}
          />
        </div>
        <div style={{ display: "flex", fontSize: 92, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1.05 }}>
          <span>Find&nbsp;</span>
          <span style={{ background: "#D7FF3A", borderRadius: 22, padding: "0 18px" }}>groups</span>
          <span>&nbsp;you need.</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: 800, color: "#6E6B66" }}>
          <span>WhatsApp · Facebook · Telegram</span>
          <span>groups.pathfynder.ca</span>
        </div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: "Bricolage", data: font, weight: 800, style: "normal" }] : [] }
  );
}
