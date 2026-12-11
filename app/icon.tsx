import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

// Favicon: lime dot from the logo on a dark tile.
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#111113", borderRadius: 16 }}>
        <div style={{ width: 30, height: 30, borderRadius: 30, background: "#D7FF3A" }} />
      </div>
    ),
    size
  );
}
