

export const SANS = "Geist, Inter, 'Segoe UI', -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif";
export const MONO = "'Geist Mono', ui-monospace, 'SF Mono', 'JetBrains Mono', 'Cascadia Code', Consolas, monospace";

export const W = 900;
export const R = 12; 

export function palette(dark) {
  return dark
    ? {
        bg: "#0a0a0b",
        surface: "#111113",
        raised: "#18181b",
        text: "#ededed",
        muted: "#8a8a93",
        faint: "#4d4d55",
        border: "#1f1f22",
        grid: "#ffffff",
        gridOp: 0.045,
        accent: "#a57aff",
        ok: "#4ade80",
        chipBg: "#111113",
        chipFg: "#ededed",
        // stat values
        star: "#facc15",
        commit: "#4ade80",
        pr: "#60a5fa",
      }
    : {
        bg: "#f9f6ff",
        surface: "#f1ebff",
        raised: "#efe8ff",
        text: "#14101f",
        muted: "#635c78",
        faint: "#a99fc4",
        border: "#e0d5fa",
        grid: "#7c4ddb",
        gridOp: 0.14,
        accent: "#7c4ddb",
        ok: "#16a34a",
        chipBg: "#ece3ff",
        chipFg: "#5b32c0",
        star: "#ca8a04",
        commit: "#16a34a",
        pr: "#2563eb",
      };
}

export function escapeXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const label = (c, x, y, num, text) =>
  `<text x="${x}" y="${y}" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${c.muted}"><tspan fill="${c.accent}">${num}</tspan>  ${text}</text>`;

export function svgResponse(svg) {
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
