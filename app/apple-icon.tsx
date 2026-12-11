import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#111113" }}>
        <div style={{ width: 84, height: 84, borderRadius: 84, background: "#D7FF3A" }} />
      </div>
    ),
    size
  );
}
