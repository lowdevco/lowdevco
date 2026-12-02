import { INFO } from "./info.js";
import { SANS, MONO, W, R, palette, escapeXml, svgResponse } from "./theme.js";

export const config = { runtime: "edge" };

export default async function handler(req) {
  const dark = new URL(req.url).searchParams.get("theme") !== "light";
  const c = palette(dark);

  const H = 236;
  const PAD = 32;

  const TYPE_Y = 206;
  const TYPE_X = PAD;
  const lines = INFO.typingLines.map((l) => l.replace(/^>_\s*/, ""));
  const dur = 4;
  const total = lines.length * dur;
  let clips = "";
  let typed = "";
  lines.forEach((line, i) => {
    const s = i * dur;
    const kt = `0; ${s / total}; ${(s + 1.5) / total}; ${(s + dur - 0.1) / total}; ${(s + dur) / total}; 1`;
    clips += `<clipPath id="tc${i}"><rect x="${TYPE_X}" y="${TYPE_Y - 14}" height="20" width="0"><animate attributeName="width" values="0; 0; 836; 836; 0; 0" keyTimes="${kt}" dur="${total}s" repeatCount="indefinite"/></rect></clipPath>`;
    typed += `<text x="${TYPE_X}" y="${TYPE_Y}" font-family="${MONO}" font-size="12.5" fill="${c.text}" clip-path="url(#tc${i})" opacity="0">${escapeXml(line)}<animate attributeName="opacity" values="0; 0; 1; 1; 0; 0" keyTimes="${kt}" dur="${total}s" repeatCount="indefinite"/></text>`;
  });

  // status pill (top right)
  const pillW = INFO.statusBadge.length * 7.2 + 36;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <clipPath id="sheet"><rect width="${W}" height="${H + R * 2}" rx="${R}"/></clipPath>
  <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.9" fill="${c.grid}" opacity="${c.gridOp}"/></pattern>
  ${clips}
</defs>
<style>
  @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
  @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
  .pulse { animation: pulse 2.2s ease-in-out infinite; }
  .caret { animation: blink 1s step-end infinite; }
</style>
<g clip-path="url(#sheet)">
  <rect width="${W}" height="${H}" fill="${c.bg}"/>
  <rect width="${W}" height="${H}" fill="url(#dots)"/>

  <!-- top bar -->
  <text x="${PAD}" y="36" font-family="${MONO}" font-size="13" fill="${c.muted}">&gt;_ <tspan fill="${c.text}" font-weight="600">${escapeXml(INFO.handle)}</tspan></text>
  <rect x="${W - PAD - pillW}" y="18" width="${pillW}" height="28" rx="14" fill="${c.bg}" stroke="${c.border}"/>
  <circle cx="${W - PAD - pillW + 16}" cy="32" r="3.5" fill="${c.ok}" class="pulse"/>
  <text x="${W - PAD - pillW + 28}" y="36.5" font-family="${SANS}" font-size="12" font-weight="600" fill="${c.text}">${escapeXml(INFO.statusBadge)}</text>

  <!-- intro -->
  <text x="${PAD}" y="96" font-family="${MONO}" font-size="13" fill="${c.accent}">// ${escapeXml(INFO.role)} · ${escapeXml(INFO.skillsSubtitle)}</text>
  <text x="${PAD - 3}" y="154" font-family="${SANS}" font-size="60" font-weight="700" letter-spacing="-2.5" fill="${c.text}">${escapeXml(INFO.name)}<tspan fill="${c.accent}">.</tspan></text>
  <text x="${PAD}" y="${TYPE_Y - 26}" font-family="${MONO}" font-size="12" fill="${c.muted}"><tspan fill="${c.accent}">~$</tspan> whoami</text>
  ${typed}


</g>
<!-- sheet border: open at the bottom so the next card joins seamlessly -->
<path d="M0.5 ${H} V${R + 0.5} A${R - 0.5} ${R - 0.5} 0 0 1 ${R + 0.5} 0.5 H${W - R - 0.5} A${R - 0.5} ${R - 0.5} 0 0 1 ${W - 0.5} ${R + 0.5} V${H}" fill="none" stroke="${c.border}"/>
</svg>`;

  return svgResponse(svg);
}
