import { INFO } from "./info.js";
import { SANS, MONO, W, R, palette, svgResponse } from "./theme.js";

export const config = { runtime: "edge" };


const MAIN_W = 495;
const LINK_W = 135;

export default async function handler(req) {
  const params = new URL(req.url).searchParams;
  const dark = params.get("theme") !== "light";
  const c = palette(dark);
  const link = params.has("link") ? Number(params.get("link")) : null;

  const H = 112;
  const PAD = 32;
  const PH = 38;
  const PY = (H - PH) / 2;
  const PW = LINK_W - 22;

  const pills = INFO.links
    .map((l, i, a) => {
      const px = MAIN_W + i * LINK_W;
      const primary = i === a.length - 1;
      const fill = primary ? c.text : c.bg;
      const fg = primary ? c.bg : c.text;
      return `<rect x="${px + 0.5}" y="${PY + 0.5}" width="${PW}" height="${PH}" rx="${PH / 2}" fill="${fill}" stroke="${primary ? c.text : c.border}"/>
  <text x="${px + 18}" y="${PY + 24}" font-family="${SANS}" font-size="13" font-weight="600" fill="${fg}">${l.label}</text>
  <text x="${px + PW - 14}" y="${PY + 24}" text-anchor="end" font-family="${SANS}" font-size="13" fill="${fg}">↗</text>`;
    })
    .join("\n  ");

  const vx = link === null ? 0 : MAIN_W + link * LINK_W;
  const vw = link === null ? MAIN_W : LINK_W;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${H}" viewBox="${vx} 0 ${vw} ${H}">
<defs>
  <clipPath id="sheet"><rect y="${-R * 2}" width="${W}" height="${H + R * 2}" rx="${R}"/></clipPath>
</defs>
<style>
  @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
  .pulse { animation: pulse 2.2s ease-in-out infinite; }
</style>
<g clip-path="url(#sheet)">
  <rect width="${W}" height="${H}" fill="${c.bg}"/>
  <text x="${PAD}" y="${PY + 14}" font-family="${SANS}" font-size="20" font-weight="700" letter-spacing="-0.5" fill="${c.text}">Let's build something together<tspan fill="${c.accent}">.</tspan></text>
  <circle cx="${PAD + 4}" cy="${PY + 34}" r="3.5" fill="${c.ok}" class="pulse"/>
  <text x="${PAD + 16}" y="${PY + 38}" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${c.muted}">OFW  ·  CONNECT · COLLABORATE · BUILD</text>
  ${pills}
</g>
<!-- sheet border: open at the top so it joins the card above -->
<path d="M0.5 0 V${H - R - 0.5} A${R - 0.5} ${R - 0.5} 0 0 0 ${R + 0.5} ${H - 0.5} H${W - R - 0.5} A${R - 0.5} ${R - 0.5} 0 0 0 ${W - 0.5} ${H - R - 0.5} V0" fill="none" stroke="${c.border}"/>
<line x1="0" y1="0.5" x2="${W}" y2="0.5" stroke="${c.border}"/>
</svg>`;

  return svgResponse(svg);
}
