import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Campus Pod — Find your people. Build something together.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Share card with the uploaded Campus Pod logo (public/brand/campus-pod-logo.png, 1114×240).
export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public/brand/campus-pod-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fbf5ef", padding: 72 }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={logoSrc} width={418} height={90} />
        <div style={{ display: "flex", flexDirection: "column", fontSize: 86, fontWeight: 800, lineHeight: 1.02, color: "#1c1917" }}>
          <span>Find your people.</span>
          <span>Build something</span>
          <span style={{ color: "#e9a2b2" }}>together.</span>
        </div>
        <div style={{ display: "flex", height: 18, background: "#d71841", borderRadius: 9, width: 420 }} />
      </div>
    ),
    size,
  );
}
