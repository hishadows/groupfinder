import { ImageResponse } from "next/og";
import { loadDisplayFont } from "./ogFont";

// Home-screen / app icon: the "groups●" wordmark on a lime tile.
// `inset` leaves a safe zone for Android maskable icons (they get cropped to a circle).
export async function appIcon(px: number, inset = 0) {
  const font = await loadDisplayFont("groups");
  const inner = px * (1 - inset * 2);
  const fs = inner * 0.27;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#D7FF3A" }}>
        <div style={{ display: "flex", alignItems: "flex-end", color: "#111113", fontFamily: font ? "Bricolage" : "sans-serif" }}>
          <span style={{ fontSize: fs, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 1 }}>groups</span>
          <span
            style={{
              width: fs * 0.26,
              height: fs * 0.26,
              borderRadius: fs,
              background: "#111113",
              marginLeft: fs * 0.05,
              marginBottom: fs * 0.1,
            }}
          />
        </div>
      </div>
    ),
    { width: px, height: px, fonts: font ? [{ name: "Bricolage", data: font, weight: 800, style: "normal" }] : [] }
  );
}

// Small favicon: just "g" + dot, readable at 16–32px.
export async function favicon(px: number) {
  const font = await loadDisplayFont("g");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#D7FF3A", borderRadius: px * 0.22 }}>
        <div style={{ display: "flex", alignItems: "flex-end", color: "#111113", fontFamily: font ? "Bricolage" : "sans-serif" }}>
          <span style={{ fontSize: px * 0.78, fontWeight: 800, lineHeight: 0.8, marginBottom: px * 0.12 }}>g</span>
          <span style={{ width: px * 0.16, height: px * 0.16, borderRadius: px, background: "#111113", marginLeft: px * 0.02, marginBottom: px * 0.12 }} />
        </div>
      </div>
    ),
    { width: px, height: px, fonts: font ? [{ name: "Bricolage", data: font, weight: 800, style: "normal" }] : [] }
  );
}
