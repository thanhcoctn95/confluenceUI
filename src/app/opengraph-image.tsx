import { ImageResponse } from "next/og";

export const alt = "Confluence UI — UI for AI agents";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: 72, background: "#0c0c0d", color: "#ededed" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26 }}>
        <div style={{ display: "flex", width: 32, height: 32, alignItems: "center", justifyContent: "center", borderRadius: 8, background: "#c9affd", color: "#0c0c0d" }}>✦</div>
        Confluence UI
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 108 }}>
        <div style={{ fontSize: 88, letterSpacing: -4 }}>UI for AI agents</div>
        <div style={{ marginTop: 22, fontSize: 30, color: "#9a9a9c" }}>Free React components for AI products.</div>
      </div>
      <div style={{ display: "flex", marginTop: "auto", fontSize: 24, color: "#c9affd" }}>268 pieces · 75 free · Copy it, own it, ship it.</div>
    </div>,
    size,
  );
}
