import crypto from 'node:crypto';
import { buildFontFaceCss } from './fonts.mjs';
import { getIconSvg } from './icons.mjs';

export function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function wrapSvg({ width, height, textForFont, styles = '', body }) {
  const fontCss = await buildFontFaceCss(textForFont || ' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
    ${fontCss}
    .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', Helvetica, Arial, sans-serif; }
    .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    ${styles}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; transition: none !important; opacity: 1 !important; transform: none !important; }
    }
  </style>
  ${body}
</svg>`;
}

function cardFrame(width, height, theme, id = 'topEdge') {
  return `
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${theme.primary}" stop-opacity="0"/>
        <stop offset="28%" stop-color="${theme.primary}" stop-opacity="0.55"/>
        <stop offset="72%" stop-color="${theme.secondary}" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="${theme.secondary}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="16" fill="${theme.card}" stroke="${theme.border}" stroke-width="1.5"/>
    <line x1="24" y1="1.2" x2="${width - 24}" y2="1.2" stroke="url(#${id})" stroke-width="1.5"/>
  `;
}

function sampleBadge(x, y, theme) {
  return `<g transform="translate(${x}, ${y})">
    <rect width="74" height="22" rx="11" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
    <text class="mono" x="37" y="14.5" text-anchor="middle" font-size="10" font-weight="600" fill="${theme.muted}">Sample</text>
  </g>`;
}

export async function renderHeroCard({ config, avatarBase64, theme }) {
  const width = 1280;
  const height = 296;
  const textForFont = `PORTFOLIO // SOFTWARE ENGINEER @${config.username} ${config.location} TÜBİTAK 2209-A credo.config.ts const developer focus building stack status Flutter .NET AI StadPixel Kardeş Kütüphane Dart C# Python Supabase Shipping production apps`;

  const dotPattern = [];
  for (let gx = 32; gx < width - 20; gx += 28) {
    for (let gy = 24; gy < height - 20; gy += 28) {
      dotPattern.push(`<circle cx="${gx}" cy="${gy}" r="1" fill="${theme.border}" opacity="0.45"/>`);
    }
  }

  const styles = `
    @keyframes ambientShift {
      0%, 100% { opacity: 0.78; }
      50% { opacity: 1; }
    }
    @keyframes cursorBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    .hero-glow { animation: ambientShift 7s ease-in-out infinite; }
    .cursor { animation: cursorBlink 1.1s step-end infinite; }
  `;

  const body = `
    <defs>
      <linearGradient id="heroRim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${theme.primary}"/>
        <stop offset="100%" stop-color="${theme.secondary}"/>
      </linearGradient>
      <radialGradient id="glowL" cx="14%" cy="45%" r="40%">
        <stop offset="0%" stop-color="${theme.primary}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${theme.primary}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glowR" cx="84%" cy="28%" r="45%">
        <stop offset="0%" stop-color="${theme.secondary}" stop-opacity="0.20"/>
        <stop offset="100%" stop-color="${theme.secondary}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="heroClip">
        <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16"/>
      </clipPath>
      <clipPath id="squircleClip">
        <rect x="44" y="64" width="168" height="168" rx="30"/>
      </clipPath>
    </defs>

    ${cardFrame(width, height, theme, 'heroEdge')}
    <g clip-path="url(#heroClip)">
      ${dotPattern.join('')}
      <rect class="hero-glow" x="0" y="0" width="${width}" height="${height}" fill="url(#glowL)"/>
      <rect class="hero-glow" x="0" y="0" width="${width}" height="${height}" fill="url(#glowR)"/>
    </g>

    <!-- Studio Squircle Portrait -->
    <rect x="41.5" y="61.5" width="173" height="173" rx="32" fill="none" stroke="url(#heroRim)" stroke-width="2.5"/>
    <image href="data:image/png;base64,${avatarBase64}" x="44" y="64" width="168" height="168" clip-path="url(#squircleClip)" preserveAspectRatio="xMidYMid slice"/>
    <g transform="translate(154, 212)">
      <rect width="70" height="22" rx="11" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.2"/>
      <circle cx="13" cy="11" r="4" fill="#3FB950"/>
      <text class="mono" x="42" y="14.5" text-anchor="middle" font-size="10" font-weight="700" fill="${theme.text}">ONLINE</text>
    </g>

    <!-- Center Editorial Bio -->
    <g transform="translate(248, 56)">
      <text class="mono" x="0" y="14" font-size="11.5" font-weight="700" letter-spacing="1.4" fill="${theme.primary}">PORTFOLIO <tspan fill="${theme.muted}">//</tspan> SOFTWARE ENGINEER</text>
      <text class="sans" x="0" y="62" font-size="42" font-weight="800" letter-spacing="-1.1" fill="${theme.text}">${esc(config.fullName)}</text>
      <text class="mono" x="0" y="92" font-size="14" font-weight="600" fill="${theme.primary}">@${esc(config.username)} <tspan fill="${theme.muted}" font-weight="400">· ${esc(config.location)}</tspan></text>

      <text class="sans" x="0" y="130" font-size="15.5" font-weight="400" fill="${theme.muted}">Flutter &amp; Backend Developer crafting product-focused</text>
      <text class="sans" x="0" y="152" font-size="15.5" font-weight="400" fill="${theme.muted}">mobile apps, scalable APIs &amp; applied AI systems.</text>

      <g transform="translate(0, 174)">
        <rect width="122" height="26" rx="8" fill="${theme.primary}" fill-opacity="0.12" stroke="${theme.primary}" stroke-opacity="0.35" stroke-width="1"/>
        <text class="mono" x="61" y="17" text-anchor="middle" font-size="11" font-weight="700" fill="${theme.primary}">Flutter &amp; .NET</text>

        <rect x="132" width="114" height="26" rx="8" fill="${theme.secondary}" fill-opacity="0.12" stroke="${theme.secondary}" stroke-opacity="0.35" stroke-width="1"/>
        <text class="mono" x="189" y="17" text-anchor="middle" font-size="11" font-weight="700" fill="${theme.secondary}">Applied AI</text>

        <rect x="256" width="136" height="26" rx="8" fill="${theme.tile}" stroke="${theme.border}" stroke-width="1"/>
        <text class="mono" x="324" y="17" text-anchor="middle" font-size="11" font-weight="600" fill="${theme.text}">TÜBİTAK 2209-A</text>
      </g>
    </g>

    <!-- Right IDE Config Card -->
    <g transform="translate(816, 40)">
      <rect width="424" height="216" rx="12" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.2"/>
      <rect width="424" height="34" rx="12" fill="${theme.tile}"/>
      <rect y="22" width="424" height="12" fill="${theme.tile}"/>
      <line x1="0" y1="34" x2="424" y2="34" stroke="${theme.border}" stroke-width="1"/>
      <circle cx="18" cy="17" r="4.5" fill="#FF5F56" opacity="0.9"/>
      <circle cx="33" cy="17" r="4.5" fill="#FFBD2E" opacity="0.9"/>
      <circle cx="48" cy="17" r="4.5" fill="#27C93F" opacity="0.9"/>
      <text class="mono" x="68" y="21" font-size="11.5" font-weight="600" fill="${theme.muted}">credo.config.ts</text>

      <g transform="translate(18, 60)" font-size="12.2">
        <text class="mono" y="0" fill="${theme.secondary}">const <tspan fill="${theme.text}" font-weight="700">profile</tspan> <tspan fill="${theme.muted}">= {</tspan></text>
        <text class="mono" y="26" fill="${theme.muted}">  focus:    <tspan fill="${theme.primary}">"Flutter · Backend · AI"</tspan>,</text>
        <text class="mono" y="52" fill="${theme.muted}">  building: <tspan fill="#3FB950">["StadPixel", "Kardeş Kütüphane"]</tspan>,</text>
        <text class="mono" y="78" fill="${theme.muted}">  stack:    <tspan fill="${theme.primary}">["Dart", "C#", "Python", "Supabase"]</tspan>,</text>
        <text class="mono" y="104" fill="${theme.muted}">  status:   <tspan fill="${theme.secondary}">"Shipping production apps"</tspan></text>
        <text class="mono" y="130" fill="${theme.muted}">};</text>
        <rect class="cursor" x="22" y="119" width="7" height="13" rx="1.5" fill="${theme.primary}"/>
      </g>
    </g>
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderAboutBento({ config, theme }) {
  const width = 630;
  const height = 296;
  const rows = config.about;

  const badgeColors = [theme.primary, theme.secondary, '#3FB950', theme.muted];
  const items = rows.map((item, idx) => {
    const y = 80 + idx * 52;
    const hash = shortHash(`${item.date}:${item.message}`);
    const [prefix, ...rest] = item.message.split(':');
    const cleanMsg = rest.join(':').trim() || item.message;
    const tag = rest.length > 0 ? prefix.trim() : 'log';
    const tagColor = badgeColors[idx % badgeColors.length];
    const tagW = Math.max(48, tag.length * 7.2 + 16);

    return `<g transform="translate(26, ${y})">
      <circle cx="8" cy="10" r="5" fill="${idx === 0 ? theme.secondary : theme.primary}"/>
      ${idx === 0 ? `<circle cx="8" cy="10" r="9" fill="${theme.secondary}" opacity="0.22"/>` : ''}
      <text class="mono" x="26" y="14" font-size="12" font-weight="700" fill="${theme.primary}">${hash}</text>
      <rect x="86" y="0" width="${tagW}" height="19" rx="5" fill="${tagColor}" fill-opacity="0.14" stroke="${tagColor}" stroke-opacity="0.4" stroke-width="1"/>
      <text class="mono" x="${86 + tagW / 2}" y="13" text-anchor="middle" font-size="10.5" font-weight="700" fill="${tagColor}">${esc(tag)}</text>
      <text class="mono" x="578" y="14" text-anchor="end" font-size="11.5" fill="${theme.muted}">${esc(item.date)}</text>
      <text class="sans" x="26" y="36" font-size="13.5" font-weight="500" fill="${theme.text}">${esc(cleanMsg)}</text>
    </g>`;
  });

  const textForFont = `01 // RECENT LOGS main ${rows.map((r) => `${shortHash(`${r.date}:${r.message}`)} ${r.date} ${r.message.split(':')[0]}`).join(' ')}`;

  const body = `
    ${cardFrame(width, height, theme, 'aboutEdge')}
    <text class="mono" x="26" y="36" font-size="12" font-weight="700" letter-spacing="0.8" fill="${theme.muted}">01 <tspan fill="${theme.primary}">//</tspan> RECENT LOGS</text>
    <g transform="translate(514, 18)">
      <rect width="90" height="24" rx="8" fill="${theme.secondary}" fill-opacity="0.14" stroke="${theme.secondary}" stroke-opacity="0.45" stroke-width="1"/>
      <circle cx="14" cy="12" r="3.5" fill="${theme.secondary}"/>
      <text class="mono" x="52" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="${theme.secondary}">main</text>
    </g>
    <line x1="26" y1="54" x2="604" y2="54" stroke="${theme.border}" stroke-width="1"/>
    <line x1="34" y1="90" x2="34" y2="246" stroke="${theme.border}" stroke-width="1.5"/>
    ${items.join('\n    ')}
  `;

  return wrapSvg({ width, height, textForFont, body });
}

export async function renderStatsLangBento({ data, isSample, theme }) {
  const width = 630;
  const height = 296;

  const metrics = [
    { label: 'Commits', val: data.stats.commits, accent: theme.primary },
    { label: 'PRs', val: data.stats.prs, accent: theme.secondary },
    { label: 'Issues', val: data.stats.issues, accent: theme.primary },
    { label: 'Stars', val: data.stats.stars, accent: theme.secondary },
    { label: 'Repos', val: data.stats.repos, accent: '#3FB950' },
  ];

  const tileW = 108;
  const kpis = metrics.map((m, i) => {
    const x = 24 + i * (tileW + 10);
    return `<g transform="translate(${x}, 68)">
      <rect width="${tileW}" height="76" rx="11" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
      <rect x="18" y="0.5" width="${tileW - 36}" height="2.5" rx="1.25" fill="${m.accent}"/>
      <text class="sans" x="${tileW / 2}" y="39" text-anchor="middle" font-size="22" font-weight="800" fill="${theme.text}">${m.val}</text>
      <text class="mono" x="${tileW / 2}" y="59" text-anchor="middle" font-size="11" font-weight="600" fill="${theme.muted}">${m.label}</text>
    </g>`;
  });

  const topLangs = data.languages.slice(0, 6);
  const totalPct = topLangs.reduce((s, l) => s + l.percent, 0) || 1;
  const barW = 582;
  let curX = 0;
  const palette = [theme.primary, theme.secondary, '#3FB950', '#F59E0B', '#EC4899', '#38BDF8'];

  const segments = topLangs.map((l, idx) => {
    const w = idx === topLangs.length - 1 ? barW - curX : Math.max(8, Math.round((l.percent / totalPct) * barW));
    const color = l.color || palette[idx % palette.length];
    const seg = `<rect x="${curX}" y="0" width="${w}" height="10" fill="${color}"/>`;
    curX += w;
    return seg;
  });

  const legend = topLangs.map((l, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const lx = 24 + col * 298;
    const ly = 212 + row * 26;
    const color = l.color || palette[idx % palette.length];
    const pct = Math.round((l.percent / totalPct) * 100);
    const miniW = Math.max(6, Math.round((pct / 100) * 90));
    return `<g transform="translate(${lx}, ${ly})">
      <circle cx="5" cy="-4" r="4.5" fill="${color}"/>
      <text class="sans" x="16" y="0" font-size="12.5" font-weight="600" fill="${theme.text}">${esc(l.name)}</text>
      <rect x="136" y="-8" width="90" height="6" rx="3" fill="${theme.tile}"/>
      <rect x="136" y="-8" width="${miniW}" height="6" rx="3" fill="${color}"/>
      <text class="mono" x="278" y="0" text-anchor="end" font-size="12" font-weight="600" fill="${theme.muted}">${pct}%</text>
    </g>`;
  });

  const textForFont = `02 // GITHUB TELEMETRY LANGUAGE SHARE Sample 0123456789% ${metrics.map((m) => m.label).join(' ')} ${topLangs.map((l) => l.name).join(' ')}`;

  const body = `
    ${cardFrame(width, height, theme, 'statsEdge')}
    <text class="mono" x="24" y="36" font-size="12" font-weight="700" letter-spacing="0.8" fill="${theme.muted}">02 <tspan fill="${theme.primary}">//</tspan> GITHUB TELEMETRY</text>
    ${isSample ? sampleBadge(width - 98, 18, theme) : ''}
    <line x1="24" y1="54" x2="606" y2="54" stroke="${theme.border}" stroke-width="1"/>
    ${kpis.join('\n    ')}
    <text class="mono" x="24" y="168" font-size="11" font-weight="700" letter-spacing="0.7" fill="${theme.muted}">LANGUAGE SHARE</text>
    <defs>
      <clipPath id="langBarClip"><rect x="0" y="0" width="${barW}" height="10" rx="5"/></clipPath>
    </defs>
    <g transform="translate(24, 178)" clip-path="url(#langBarClip)">
      ${segments.join('\n      ')}
    </g>
    ${legend.join('\n    ')}
  `;

  return wrapSvg({ width, height, textForFont, body });
}

export async function renderStackBento({ config, theme }) {
  const width = 1280;
  const height = 284;

  const groups = [
    {
      title: 'MOBILE &amp; CLIENT',
      accent: theme.primary,
      x: 24,
      w: 392,
      tools: ['Flutter', 'Dart', 'Swift', 'Firebase'],
    },
    {
      title: 'BACKEND &amp; LANGUAGES',
      accent: theme.secondary,
      x: 432,
      w: 412,
      tools: ['C#', '.NET', 'Python', 'Node.js', 'JavaScript', 'Supabase'],
    },
    {
      title: 'DATA &amp; INFRASTRUCTURE',
      accent: '#3FB950',
      x: 860,
      w: 396,
      tools: ['PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Git', 'GitHub Actions'],
    },
  ];

  // Fallback if user edits config.stack outside defaults: ensure any extra/changed items render gracefully
  const groupedSet = new Set(groups.flatMap((g) => g.tools));
  const allConfigured = config.stack.slice(0, 16);
  const usesCustom = allConfigured.some((t) => !groupedSet.has(t));

  let panelsHtml = '';
  if (!usesCustom) {
    panelsHtml = groups.map((g) => {
      const cols = 2;
      const rows = Math.ceil(g.tools.length / cols);
      const cellW = Math.floor((g.w - 36) / cols);
      const gap = 8;
      const totalGridH = 142;
      const cellH = Math.floor((totalGridH - (rows - 1) * gap) / rows);

      const tiles = g.tools.map((tool, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const tx = 14 + c * (cellW + 8);
        const ty = 42 + r * (cellH + gap);
        const icon = getIconSvg(tool, g.accent);
        const iconY = Math.round((cellH - 21) / 2);
        const textY = Math.round(cellH / 2 + 4.5);
        return `<g transform="translate(${tx}, ${ty})">
          <rect width="${cellW}" height="${cellH}" rx="9" fill="${theme.card}" stroke="${theme.border}" stroke-width="1"/>
          <g transform="translate(12, ${iconY}) scale(0.88)">${icon}</g>
          <text class="sans" x="42" y="${textY}" font-size="13" font-weight="600" fill="${theme.text}">${esc(tool)}</text>
        </g>`;
      });

      return `<g transform="translate(${g.x}, 66)">
        <rect width="${g.w}" height="196" rx="12" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
        <circle cx="18" cy="21" r="4" fill="${g.accent}"/>
        <text class="mono" x="30" y="25" font-size="11" font-weight="700" letter-spacing="0.7" fill="${theme.muted}">${g.title}</text>
        ${tiles.join('\n        ')}
      </g>`;
    }).join('\n    ');
  } else {
    const cols = 8;
    const pillW = 144;
    const pillH = 48;
    panelsHtml = allConfigured.map((tool, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = 24 + c * (pillW + 11);
      const y = 78 + r * (pillH + 14);
      const accent = i % 2 === 0 ? theme.primary : theme.secondary;
      const icon = getIconSvg(tool, accent);
      return `<g transform="translate(${x}, ${y})">
        <rect width="${pillW}" height="${pillH}" rx="10" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
        <g transform="translate(12, 12) scale(0.95)">${icon}</g>
        <text class="sans" x="44" y="28.5" font-size="12.5" font-weight="600" fill="${theme.text}">${esc(tool)}</text>
      </g>`;
    }).join('\n    ');
  }

  const textForFont = `03 // ENGINEERING ARSENAL 16 TOOLS MOBILE & CLIENT BACKEND & LANGUAGES DATA & INFRASTRUCTURE ${allConfigured.join(' ')}`;

  const body = `
    ${cardFrame(width, height, theme, 'stackEdge')}
    <text class="mono" x="24" y="36" font-size="12" font-weight="700" letter-spacing="0.8" fill="${theme.muted}">03 <tspan fill="${theme.primary}">//</tspan> ENGINEERING ARSENAL</text>
    <text class="mono" x="1256" y="36" text-anchor="end" font-size="11.5" font-weight="600" fill="${theme.muted}">${allConfigured.length} CORE TECHNOLOGIES</text>
    <line x1="24" y1="52" x2="1256" y2="52" stroke="${theme.border}" stroke-width="1"/>
    ${panelsHtml}
  `;

  return wrapSvg({ width, height, textForFont, body });
}

export async function renderStreakBento({ data, isSample, theme }) {
  const width = 1280;
  const height = 236;
  const weeks = data.streak.weeks.slice(-52);
  const longestSet = new Set(data.streak.longest.dates || []);
  const lvlMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const gridX = 28;
  const gridY = 82;
  const step = 15.5;
  const squares = [];
  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelWeek = -4;

  weeks.forEach((w, wi) => {
    const firstDay = w.contributionDays[0];
    if (firstDay) {
      const m = new Date(firstDay.date + 'T00:00:00Z').getUTCMonth();
      if (m !== lastMonth && wi < 50) {
        lastMonth = m;
        if (wi - lastLabelWeek >= 3) {
          lastLabelWeek = wi;
          monthLabels.push(`<text class="mono" x="${(gridX + wi * step).toFixed(1)}" y="72" font-size="10.5" fill="${theme.muted}">${months[m]}</text>`);
        }
      }
    }
    w.contributionDays.forEach((d, di) => {
      const x = (gridX + wi * step).toFixed(1);
      const y = (gridY + di * step).toFixed(1);
      const isStreak = longestSet.has(d.date);
      const lvl = lvlMap[d.contributionLevel] ?? (d.contributionCount > 0 ? 2 : 0);
      const fill = isStreak ? theme.secondary : theme.squares[Math.min(3, lvl)];
      squares.push(`<rect x="${x}" y="${y}" width="12.5" height="12.5" rx="3" fill="${fill}"/>`);
    });
  });

  const cur = data.streak.current;
  const lng = data.streak.longest;
  const curRange = cur.start && cur.end ? `${cur.start} → ${cur.end}` : 'No active streak';
  const lngRange = lng.start && lng.end ? `${lng.start} → ${lng.end}` : '—';
  const textForFont = `04 // CONTRIBUTION CADENCE Sample ${months.join(' ')} TOTAL CONTRIBUTIONS CURRENT STREAK LONGEST STREAK ${data.streak.totalContributions} ${cur.count} days ${lng.count} days ${curRange} ${lngRange}`;

  const body = `
    ${cardFrame(width, height, theme, 'streakEdge')}
    <text class="mono" x="28" y="36" font-size="12" font-weight="700" letter-spacing="0.8" fill="${theme.muted}">04 <tspan fill="${theme.primary}">//</tspan> CONTRIBUTION CADENCE</text>
    ${isSample ? sampleBadge(width - 102, 18, theme) : ''}
    <line x1="28" y1="52" x2="1252" y2="52" stroke="${theme.border}" stroke-width="1"/>
    ${monthLabels.join('\n    ')}
    ${squares.join('\n    ')}

    <!-- Right telemetry stack -->
    <g transform="translate(866, 66)">
      <rect width="386" height="44" rx="10" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
      <rect x="0.5" y="10" width="3" height="24" rx="1.5" fill="${theme.text}"/>
      <text class="mono" x="18" y="26" font-size="11" font-weight="600" fill="${theme.muted}">TOTAL CONTRIBUTIONS</text>
      <text class="sans" x="368" y="28" text-anchor="end" font-size="20" font-weight="800" fill="${theme.text}">${data.streak.totalContributions}</text>

      <g transform="translate(0, 52)">
        <rect width="386" height="44" rx="10" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
        <rect x="0.5" y="10" width="3" height="24" rx="1.5" fill="${theme.primary}"/>
        <text class="mono" x="18" y="20" font-size="10.5" font-weight="600" fill="${theme.muted}">CURRENT STREAK</text>
        <text class="mono" x="18" y="35" font-size="10" fill="${theme.muted}">${esc(curRange)}</text>
        <text class="sans" x="368" y="28" text-anchor="end" font-size="19" font-weight="800" fill="${theme.primary}">${cur.count} days</text>
      </g>

      <g transform="translate(0, 104)">
        <rect width="386" height="44" rx="10" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
        <rect x="0.5" y="10" width="3" height="24" rx="1.5" fill="${theme.secondary}"/>
        <text class="mono" x="18" y="20" font-size="10.5" font-weight="600" fill="${theme.muted}">LONGEST STREAK</text>
        <text class="mono" x="18" y="35" font-size="10" fill="${theme.muted}">${esc(lngRange)}</text>
        <text class="sans" x="368" y="28" text-anchor="end" font-size="19" font-weight="800" fill="${theme.secondary}">${lng.count} days</text>
      </g>
    </g>
  `;

  return wrapSvg({ width, height, textForFont, body });
}

export async function renderProjectBento({ project, index, theme }) {
  const width = 630;
  const height = 184;
  const descLines = wrapText(project.description, 58).slice(0, 2);
  const accent = index % 2 === 0 ? theme.primary : theme.secondary;
  const isPrivate = project.tags.some((t) => t.toLowerCase() === 'private');
  const statusLabel = isPrivate ? 'PRIVATE REPO' : project.url.includes('ARCA_TRIBUN') ? 'OPEN SOURCE' : 'IN DEVELOPMENT';
  const statusColor = isPrivate ? theme.secondary : '#3FB950';

  let tagX = 24;
  const tagEls = project.tags.slice(0, 3).map((tag) => {
    const w = tag.length * 7.1 + 20;
    const el = `<g transform="translate(${tagX}, 136)">
      <rect width="${w}" height="24" rx="7" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
      <text class="mono" x="${w / 2}" y="15.5" text-anchor="middle" font-size="10.8" font-weight="600" fill="${theme.muted}">${esc(tag)}</text>
    </g>`;
    tagX += w + 8;
    return el;
  });

  const textForFont = `${statusLabel} ${project.language} ${project.tags.join(' ')} ↗`;

  const body = `
    ${cardFrame(width, height, theme, `projEdge${index}`)}
    <g transform="translate(24, 22)">
      <circle cx="5" cy="7" r="4" fill="${statusColor}"/>
      <text class="mono" x="15" y="10.5" font-size="10.5" font-weight="700" letter-spacing="0.6" fill="${theme.muted}">${statusLabel}</text>

      <g transform="translate(490, 0)">
        <circle cx="0" cy="7" r="4.5" fill="${project.languageColor || accent}"/>
        <text class="mono" x="10" y="10.5" font-size="11.5" font-weight="600" fill="${theme.muted}">${esc(project.language)}</text>
      </g>
    </g>

    <text class="sans" x="24" y="64" font-size="20" font-weight="700" fill="${theme.text}">${esc(project.name)}</text>
    <text class="mono" x="606" y="62" text-anchor="end" font-size="16" font-weight="700" fill="${accent}">↗</text>

    <text class="sans" x="24" y="92" font-size="13.5" fill="${theme.muted}">${esc(descLines[0] || '')}</text>
    ${descLines[1] ? `<text class="sans" x="24" y="112" font-size="13.5" fill="${theme.muted}">${esc(descLines[1])}</text>` : ''}

    ${tagEls.join('\n    ')}
  `;

  return wrapSvg({ width, height, textForFont, body });
}

export async function renderLinkBento({ link, index, theme }) {
  const width = 305;
  const height = 74;
  const accent = index % 2 === 0 ? theme.primary : theme.secondary;
  const icon = getIconSvg(link.icon, accent);
  const textForFont = `${link.handle} ↗`;

  const body = `
    ${cardFrame(width, height, theme, `linkEdge${index}`)}
    <rect x="14" y="15" width="44" height="44" rx="11" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
    <g transform="translate(24, 25)">${icon}</g>
    <text class="sans" x="70" y="34" font-size="14" font-weight="700" fill="${theme.text}">${esc(link.label)}</text>
    <text class="mono" x="70" y="52" font-size="11" fill="${theme.muted}">${esc(link.handle)}</text>
    <text class="mono" x="288" y="42" text-anchor="end" font-size="14" font-weight="700" fill="${accent}">↗</text>
  `;

  return wrapSvg({ width, height, textForFont, body });
}
