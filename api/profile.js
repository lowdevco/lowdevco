import { INFO } from "./info.js";
import { SANS, MONO, W, palette, escapeXml, label, svgResponse } from "./theme.js";

export const config = { runtime: "edge" };

const USERNAME = INFO.handle;

const FALLBACK = {
  stars: 0,
  commits: 15,
  prs: 2,
  issues: 0,
  recentRepo: "N/A",
  langs: [
    { name: "Python", pct: 55 },
    { name: "JavaScript", pct: 25 },
    { name: "HTML", pct: 12 },
    { name: "CSS", pct: 8 },
  ],
};

const LANG_COLORS = {
  Python: "#3572a5",
  CSS: "#563d7c",
  JavaScript: "#f1e05a",
  HTML: "#e34c26",
  Shell: "#89e051",
  default: "#8b949e",
};

async function fetchStats() {
  const token =
    typeof process !== "undefined" ? process.env.GITHUB_TOKEN : undefined;
  const base = {
    "User-Agent": "lowdevco-readme/2.0",
    Accept: "application/vnd.github.v3+json",
  };
  const hdrs = token ? { ...base, Authorization: `Bearer ${token}` } : base;

  if (token) {
    const q = `{user(login:"${USERNAME}"){
      repositories(first:100,ownerAffiliations:OWNER,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){nodes{
        name
        stargazerCount
        languages(first:8,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}
      }}
      contributionsCollection{
        totalCommitContributions totalPullRequestContributions totalIssueContributions
      }
    }}`;
    try {
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { ...hdrs, "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const { data } = await res.json();
      const u = data.user;
      const stars = u.repositories.nodes.reduce(
        (s, r) => s + r.stargazerCount,
        0,
      );
      const lm = {};
      u.repositories.nodes.forEach((r) =>
        r.languages.edges.forEach(({ size, node }) => {
          if (!INFO.excludedLanguages.includes(node.name.toLowerCase())) {
            lm[node.name] = (lm[node.name] || 0) + size;
          }
        }),
      );
      const tot = Object.values(lm).reduce((a, b) => a + b, 0);
      const langs = Object.entries(lm)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 4)
        .map(([name, b]) => ({ name, pct: Math.round((b / tot) * 100) }));
      const recentRepo = u.repositories.nodes.length > 0 ? u.repositories.nodes[0].name : "N/A";
      return {
        stars,
        langs,
        recentRepo,
        commits: u.contributionsCollection.totalCommitContributions,
        prs: u.contributionsCollection.totalPullRequestContributions,
        issues: u.contributionsCollection.totalIssueContributions,
      };
    } catch {
      /* fall through to REST */
    }
  }

  try {
    const [rR, pR, iR, cR] = await Promise.allSettled([
      fetch(
        `https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner&sort=pushed&direction=desc`,
        { headers: hdrs },
      ),
      fetch(
        `https://api.github.com/search/issues?q=author:${USERNAME}+type:pr&per_page=1`,
        { headers: hdrs },
      ),
      fetch(
        `https://api.github.com/search/issues?q=author:${USERNAME}+type:issue&per_page=1`,
        { headers: hdrs },
      ),
      fetch(
        `https://api.github.com/search/commits?q=author:${USERNAME}&per_page=1`,
        {
          headers: {
            ...hdrs,
            Accept: "application/vnd.github.cloak-preview+json",
          },
        },
      ),
    ]);
    let { stars, langs, prs, issues, commits, recentRepo } = FALLBACK;

    if (rR.status === "fulfilled" && rR.value.ok) {
      const repos = await rR.value.json();
      if (Array.isArray(repos)) {
        if (repos.length > 0) recentRepo = repos[0].name;
        stars = repos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
        const lc = {};
        repos.forEach((r) => {
          if (
            r.language &&
            !INFO.excludedLanguages.includes(r.language.toLowerCase())
          ) {
            lc[r.language] = (lc[r.language] || 0) + 1;
          }
        });
        const tot = Object.values(lc).reduce((a, b) => a + b, 0);
        if (tot > 0)
          langs = Object.entries(lc)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 4)
            .map(([name, cnt]) => ({
              name,
              pct: Math.round((cnt / tot) * 100),
            }));
      }
    }
    if (pR.status === "fulfilled" && pR.value.ok) {
      const d = await pR.value.json();
      prs = d.total_count ?? prs;
    }
    if (iR.status === "fulfilled" && iR.value.ok) {
      const d = await iR.value.json();
      issues = d.total_count ?? issues;
    }
    if (cR.status === "fulfilled" && cR.value.ok) {
      const d = await cR.value.json();
      commits = d.total_count ?? commits;
    }
    return { stars, commits, prs, issues, langs, recentRepo };
  } catch {
    return FALLBACK;
  }
}

export default async function handler(req) {
  const dark = new URL(req.url).searchParams.get("theme") !== "light";
  const c = palette(dark);
  const { stars, commits, prs, langs, recentRepo } = await fetchStats();

  const P = 32;
  const DIV = 470; // column split
  const RX = DIV + P;
  const RW = W - RX - P; // right column inner width

  let y = 78;
  let left = `<text x="${P}" y="${y}" font-family="${SANS}" font-size="17" font-weight="600" fill="${c.text}">${escapeXml(INFO.headlineLine1)}</text>`;
  y += 24;
  left += `<text x="${P}" y="${y}" font-family="${SANS}" font-size="17" font-weight="600" fill="${c.accent}">${escapeXml(INFO.headlineLine2)}</text>`;
  y += 34;
  INFO.aboutParagraphs.forEach((t) => {
    if (t) left += `<text x="${P}" y="${y}" font-family="${SANS}" font-size="13.5" fill="${c.muted}">${escapeXml(t)}</text>`;
    y += t ? 21 : 12;
  });

  // tech chips, wrapped to column width
  y += 10;
  let cx = P;
  const CH = 26;
  INFO.technologies.forEach((t) => {
    const w = t.length * 7 + 22;
    if (cx + w > DIV - P) {
      cx = P;
      y += CH + 8;
    }
    left += `<rect x="${cx + 0.5}" y="${y + 0.5}" width="${w}" height="${CH}" rx="6" fill="${c.chipBg}" stroke="${c.border}"/>
  <text x="${cx + 0.5 + w / 2}" y="${y + 17.5}" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${c.chipFg}">${escapeXml(t)}</text>`;
    cx += w + 8;
  });
  const leftBottom = y + CH + 36;

  const GY = 60, GH = 88, CW = RW / 3;
  const STATS = [
    ["STARS", stars, c.star],
    ["COMMITS", commits, c.commit],
    ["PULL REQS", prs, c.pr],
  ];
  let right = `<rect x="${RX + 0.5}" y="${GY + 0.5}" width="${RW - 1}" height="${GH}" rx="8" fill="${c.surface}" stroke="${c.border}"/>`;
  right += STATS.map(([l, v, col], i) => {
    const x = RX + i * CW;
    return `${i ? `<line x1="${x + 0.5}" y1="${GY}" x2="${x + 0.5}" y2="${GY + GH}" stroke="${c.border}"/>` : ""}
  <rect x="${x + 16}" y="${GY + 20}" width="7" height="7" rx="2" fill="${col}"/>
  <text x="${x + 30}" y="${GY + 28}" font-family="${MONO}" font-size="10" letter-spacing="1.5" fill="${c.muted}">${l}</text>
  <text x="${x + 16}" y="${GY + 68}" font-family="${SANS}" font-size="30" font-weight="700" letter-spacing="-1" fill="${col}">${escapeXml(v)}</text>`;
  }).join("\n");

  // latest push row
  const LY = GY + GH + 10, LH = 42;
  right += `
  <rect x="${RX + 0.5}" y="${LY + 0.5}" width="${RW - 1}" height="${LH}" rx="8" fill="${c.surface}" stroke="${c.border}"/>
  <text x="${RX + 16}" y="${LY + 26}" font-family="${MONO}" font-size="10" letter-spacing="1.5" fill="${c.muted}">LATEST PUSH</text>
  <text x="${RX + RW - 16}" y="${LY + 26.5}" text-anchor="end" font-family="${MONO}" font-size="13" font-weight="600" fill="${c.accent}">${escapeXml(recentRepo)} ↗</text>`;

  const BY = LY + LH + 46;
  const totPct = langs.reduce((a, l) => a + l.pct, 0) || 1;
  const gaps = (langs.length - 1) * 3;
  let bx = RX;
  const segs = langs.map((l) => {
    const w = (l.pct / totPct) * (RW - gaps);
    const el = `<rect x="${bx}" y="${BY}" width="${Math.max(w, 2)}" height="6" rx="2" fill="${LANG_COLORS[l.name] || LANG_COLORS.default}"/>`;
    bx += w + 3;
    return el;
  }).join("");
  const legend = langs.map((l, i) => {
    const lx = RX + (i % 2) * (RW / 2);
    const ly = BY + 30 + Math.floor(i / 2) * 22;
    return `<rect x="${lx}" y="${ly - 8}" width="8" height="8" rx="2" fill="${LANG_COLORS[l.name] || LANG_COLORS.default}"/>
  <text x="${lx + 16}" y="${ly}" font-family="${SANS}" font-size="12.5" fill="${c.text}">${escapeXml(l.name)}<tspan dx="6" font-family="${MONO}" font-size="11" fill="${c.muted}">${l.pct}%</tspan></text>`;
  }).join("\n");
  right += `
  ${label(c, RX, BY - 16, "03", "LANGUAGES")}
  ${segs}
  ${legend}`;
  const rightBottom = BY + 30 + Math.ceil(langs.length / 2) * 22 + 60;

  const H = Math.max(leftBottom, rightBottom);

  let tx = RX;
  right += [INFO.tagBadges.primary, INFO.tagBadges.secondary].map((t) => {
    const w = t.length * 7 + 26;
    const el = `<rect x="${tx + 0.5}" y="${H - 58.5}" width="${w}" height="26" rx="13" fill="${c.bg}" stroke="${c.border}"/>
  <text x="${tx + 0.5 + w / 2}" y="${H - 41.5}" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${c.muted}">${escapeXml(t)}</text>`;
    tx += w + 8;
    return el;
  }).join("\n");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${c.bg}"/>
<!-- sheet edges: top hairline + sides, so it joins header above and the gif below -->
<line x1="0" y1="0.5" x2="${W}" y2="0.5" stroke="${c.border}"/>
<line x1="0.5" y1="0" x2="0.5" y2="${H}" stroke="${c.border}"/>
<line x1="${W - 0.5}" y1="0" x2="${W - 0.5}" y2="${H}" stroke="${c.border}"/>
<line x1="${DIV + 0.5}" y1="0" x2="${DIV + 0.5}" y2="${H}" stroke="${c.border}"/>

${label(c, P, 42, "01", "ABOUT")}
${left}

${label(c, RX, 42, "02", "GITHUB")}
${right}
</svg>`;

  return svgResponse(svg);
}
