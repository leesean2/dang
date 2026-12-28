import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

const size = { width: 1200, height: 630 };

export async function og(title: string, sub: string, count: number) {
  const font = await readFile(join(process.cwd(), "node_modules/pretendard/dist/public/static/Pretendard-Bold.otf"));
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#f4f1ea", color: "#1d1b16", fontFamily: "P" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 68, lineHeight: 1.2, wordBreak: "keep-all" }}>{title}</div>
        <div style={{ fontSize: 34, marginTop: 20, color: "#6a6459" }}>{sub}</div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, background: "#2a2721", padding: 28, height: 190 }}>
        {Array.from({ length: Math.min(12, Math.ceil(count)) }, (_, i) => (
          <div key={i} style={{ width: 72, height: i < Math.floor(count) ? 72 : 36, background: "#fff", borderBottom: "10px solid #cfc8b8" }} />
        ))}
      </div>
    </div>,
    { ...size, fonts: [{ name: "P", data: font, weight: 700 }] },
  );
}
