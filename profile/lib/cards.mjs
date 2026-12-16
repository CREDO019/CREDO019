import crypto from 'node:crypto';
import { buildFontFaceCss } from './fonts.mjs';
import { getIconSvg } from './icons.mjs';
import { textToPixelGrid } from './pixel-font.mjs';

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

async function wrapSvg({ width, height, textForFont, styles, body }) {
  const fontCss = await buildFontFaceCss(textForFont || ' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
    ${fontCss}
    svg { font-family: 'JetBrains Mono', monospace; }
    ${styles}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; transition: none !important; opacity: 1 !important; transform: none !important; stroke-dashoffset: 0 !important; }
    }
  </style>
  ${body}
</svg>`;
}

function cardFrame(width, height, theme) {
  return `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.card}" stroke="${theme.border}" stroke-width="1.5"/>`;
}

function sampleBadge(x, y, theme) {
  return `<g transform="translate(${x}, ${y})">
    <rect width="92" height="22" rx="6" fill="${theme.badgeBg}" stroke="${theme.border}" stroke-width="1"/>
    <text x="46" y="15" text-anchor="middle" font-size="10" font-weight="600" fill="${theme.muted}">Sample data</text>
  </g>`;
}

export async function renderHeaderCard({ config, avatarGrid, theme }) {
  const width = 1280;
  const height = 420;
  const cells = [];

  // 40x40 Avatar grid on the left (7px square + 1px gap = 8px step -> 320x320)
  const avX = 48;
  const avY = 50;
  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const shadeIdx = avatarGrid[r][c];
      const fill = theme.avatarShades[shadeIdx];
      const delay = ((r + c) * 0.018).toFixed(3);
      cells.push(
        `<rect class="sq" x="${avX + c * 8}" y="${avY + r * 8}" width="7" height="7" rx="1.5" fill="${fill}" style="animation-delay:${delay}s"/>`
      );
    }
  }

  // Right: 45x11 contribution grid spelling EMIRHAN in 5x7 pixel font
  const pixelRows = textToPixelGrid(config.name);
  const cols = Math.max(45, pixelRows[0].length + 4);
  const rows = 11;
  const offsetCol = Math.floor((cols - pixelRows[0].length) / 2);
  const offsetRow = 2;
  const gridX = 416;
  const gridY = 62;
  const step = 17;

  const nameSquares = [];
  const bgSquares = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const pr = r - offsetRow;
      const pc = c - offsetCol;
      const isLetter = pr >= 0 && pr < 7 && pc >= 0 && pc < pixelRows[0].length && pixelRows[pr][pc];
      const x = gridX + c * step;
      const y = gridY + r * step;

      if (isLetter) {
        const delay = (0.35 + c * 0.032).toFixed(3);
        const color = (c + r) % 7 === 0 ? theme.secondary : theme.primary;
        nameSquares.push(
          `<rect class="name-sq" x="${x}" y="${y}" width="14" height="14" rx="3" fill="${color}" style="animation-delay:${delay}s"/>`
        );
      } else {
        const rnd = (r * 31 + c * 17 + 7) % 10;
        const lvl = rnd < 5 ? 0 : rnd < 8 ? 1 : 2;
        const delay = ((r + c) * 0.015).toFixed(3);
        bgSquares.push(
          `<rect class="bg-sq" x="${x}" y="${y}" width="14" height="14" rx="3" fill="${theme.squares[lvl]}" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  const textForFont = `${config.role} ${config.location} @${config.username} ${config.fullName}`;
  const styles = `
    @keyframes sqPop {
      0%, 4% { opacity: 0.15; transform: scale(0.75); }
      14%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0.15; transform: scale(0.75); }
    }
    @keyframes nameLight {
      0%, 8% { opacity: 0.12; transform: scale(0.8); }
      18%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0.12; transform: scale(0.8); }
    }
    @keyframes bgDim {
      0%, 10% { opacity: 0.85; }
      20%, 86% { opacity: 0.42; }
      94%, 100% { opacity: 0.85; }
    }
    @keyframes sweep {
      0%, 20% { transform: translateX(-180px); opacity: 0; }
      26% { opacity: 0.35; }
      44% { transform: translateX(820px); opacity: 0; }
      100% { transform: translateX(820px); opacity: 0; }
    }
    .sq { transform-box: fill-box; transform-origin: center; animation: sqPop 12s ease-in-out infinite; }
    .name-sq { transform-box: fill-box; transform-origin: center; animation: nameLight 12s ease-in-out infinite; }
    .bg-sq { animation: bgDim 12s ease-in-out infinite; }
    .sweep-bar { animation: sweep 12s ease-in-out infinite; }
  `;

  const body = `
    <defs>
      <linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${theme.sweep}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${theme.sweep}" stop-opacity="0.7"/>
        <stop offset="100%" stop-color="${theme.sweep}" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="nameClip">
        <rect x="${gridX}" y="${gridY}" width="${cols * step}" height="${rows * step}" rx="6"/>
      </clipPath>
    </defs>
    ${cardFrame(width, height, theme)}
    ${cells.join('\n    ')}
    ${bgSquares.join('\n    ')}
    ${nameSquares.join('\n    ')}
    <g clip-path="url(#nameClip)">
      <rect class="sweep-bar" x="${gridX}" y="${gridY}" width="140" height="${rows * step}" fill="url(#sweepGrad)" opacity="0"/>
    </g>
    <text x="${gridX}" y="294" font-size="18" font-weight="700" fill="${theme.text}">${esc(config.fullName)} <tspan fill="${theme.primary}">@${esc(config.username)}</tspan></text>
    <text x="${gridX}" y="328" font-size="15" font-weight="400" fill="${theme.muted}">${esc(config.role)}</text>
    <g transform="translate(${gridX}, 352)">
      <path d="M8 1a5 5 0 0 0-5 5c0 3.75 5 9 5 9s5-5.25 5-9a5 5 0 0 0-5-5zm0 6.8a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" fill="${theme.secondary}"/>
      <text x="22" y="13" font-size="14" font-weight="400" fill="${theme.muted}">${esc(config.location)}</text>
    </g>
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderAboutCard({ config, theme }) {
  const width = 1280;
  const height = 264;
  const rows = config.about;
  const startY = 74;
  const rowStep = 44;

  const commitEls = rows.map((item, idx) => {
    const y = startY + idx * rowStep;
    const hash = shortHash(`${item.date}:${item.message}`);
    const delay = (0.2 + idx * 0.28).toFixed(2);
    const isHead = idx === 0;
    const nodeColor = isHead ? theme.secondary : theme.primary;
    const headBadge = isHead
      ? `<rect x="136" y="${y - 13}" width="118" height="20" rx="5" fill="${theme.secondary}" fill-opacity="0.18" stroke="${theme.secondary}" stroke-width="1"/>
         <text x="195" y="${y + 1}" text-anchor="middle" font-size="11" font-weight="700" fill="${theme.secondary}">HEAD -&gt; main</text>`
      : '';
    const msgX = isHead ? 268 : 136;

    return `<g class="commit-row" style="animation-delay:${delay}s">
      <rect x="44" y="${y - 7}" width="14" height="14" rx="3.5" fill="${nodeColor}"/>
      <text x="72" y="${y + 4}" font-size="13" font-weight="700" fill="${theme.primary}">${hash}</text>
      ${headBadge}
      <text x="${msgX}" y="${y + 4}" font-size="14" font-weight="400" fill="${theme.text}">${esc(item.message)}</text>
      <text x="1236" y="${y + 4}" text-anchor="end" font-size="13" font-weight="400" fill="${theme.muted}">${esc(item.date)}</text>
    </g>`;
  });

  const lineLen = (rows.length - 1) * rowStep;
  const textForFont = `git log --graph --oneline HEAD -> main ${rows.map((r) => `${shortHash(`${r.date}:${r.message}`)} ${r.message} ${r.date}`).join(' ')}`;

  const styles = `
    @keyframes lineDraw {
      0%, 4% { stroke-dashoffset: ${lineLen}; }
      18%, 86% { stroke-dashoffset: 0; }
      94%, 100% { stroke-dashoffset: ${lineLen}; }
    }
    @keyframes rowFade {
      0%, 4% { opacity: 0; transform: translateX(-10px); }
      12%, 86% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(-10px); }
    }
    .branch-line { stroke-dasharray: ${lineLen}; animation: lineDraw 12s ease-in-out infinite; }
    .commit-row { animation: rowFade 12s ease-out infinite; }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <text x="44" y="38" font-size="14" font-weight="700" fill="${theme.muted}">$ git log --graph --oneline</text>
    <line class="branch-line" x1="51" y1="${startY}" x2="51" y2="${startY + lineLen}" stroke="${theme.border}" stroke-width="2.5" stroke-linecap="round"/>
    ${commitEls.join('\n    ')}
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderStackCard({ config, theme }) {
  const width = 1280;
  const height = 316;
  const cols = 8;
  const tileW = 138;
  const tileH = 104;
  const gap = 12;
  const startX = 46;
  const startY = 66;

  const tiles = config.stack.slice(0, 16).map((tool, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = startX + c * (tileW + gap);
    const y = startY + r * (tileH + gap);
    const delay = (0.08 + i * 0.08).toFixed(2);
    const iconColor = i % 3 === 0 ? theme.primary : i % 3 === 1 ? theme.secondary : theme.text;
    const icon = getIconSvg(tool, iconColor);

    return `<g class="tile" transform="translate(${x}, ${y})" style="animation-delay:${delay}s">
      <rect width="${tileW}" height="${tileH}" rx="10" fill="${theme.tile}" stroke="${theme.border}" stroke-width="1"/>
      <g transform="translate(${(tileW - 24) / 2}, 22)">${icon}</g>
      <text x="${tileW / 2}" y="76" text-anchor="middle" font-size="12" font-weight="600" fill="${theme.text}">${esc(tool)}</text>
    </g>`;
  });

  const textForFont = `tech stack // ${config.stack.length} tools ${config.stack.join(' ')}`;
  const styles = `
    @keyframes tileFlip {
      0%, 4% { opacity: 0; transform: scaleX(0.15); }
      14%, 86% { opacity: 1; transform: scaleX(1); }
      94%, 100% { opacity: 0; transform: scaleX(0.15); }
    }
    .tile { transform-box: fill-box; transform-origin: center; animation: tileFlip 12s ease-out infinite; }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <text x="46" y="40" font-size="14" font-weight="700" fill="${theme.muted}">tech stack <tspan fill="${theme.primary}">// ${config.stack.slice(0, 16).length} tools</tspan></text>
    ${tiles.join('\n    ')}
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderStatsCard({ data, isSample, theme }) {
  const width = 630;
  const height = 300;
  const items = [
    { label: 'Commits', val: data.stats.commits },
    { label: 'PRs', val: data.stats.prs },
    { label: 'Issues', val: data.stats.issues },
    { label: 'Stars', val: data.stats.stars },
    { label: 'Repos', val: data.stats.repos },
  ];

  const maxBlocks = 7;
  const blockW = 68;
  const blockH = 16;
  const blockGap = 4;
  const baseY = 238;
  const startX = 56;
  const colStep = 112;

  const towers = items.map((it, idx) => {
    const x = startX + idx * colStep;
    const count = it.val <= 0 ? 0 : Math.min(maxBlocks, Math.max(1, Math.round(Math.log10(it.val + 1) * 2.3)));
    const blocks = [];
    for (let b = 0; b < count; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const delay = (0.12 + idx * 0.14 + b * 0.06).toFixed(2);
      const fill = b === count - 1 ? theme.secondary : theme.squares[Math.min(3, Math.max(1, Math.ceil(((b + 1) / count) * 3)))];
      blocks.push(`<rect class="blk" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${fill}" style="animation-delay:${delay}s"/>`);
    }
    const topY = baseY - count * (blockH + blockGap) - 10;
    const numDelay = (0.2 + idx * 0.14 + count * 0.06).toFixed(2);
    return `
      ${blocks.join('\n      ')}
      <text class="num" x="${x + blockW / 2}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${theme.text}" style="animation-delay:${numDelay}s">${it.val}</text>
      <text x="${x + blockW / 2}" y="264" text-anchor="middle" font-size="12" font-weight="600" fill="${theme.muted}">${it.label}</text>
    `;
  });

  const textForFont = `github stats Sample data ${items.map((i) => `${i.label} ${i.val}`).join(' ')}`;
  const styles = `
    @keyframes dropBlk {
      0%, 4% { opacity: 0; transform: translateY(-22px); }
      14%, 86% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; transform: translateY(-22px); }
    }
    @keyframes fadeNum {
      0%, 8% { opacity: 0; }
      18%, 86% { opacity: 1; }
      94%, 100% { opacity: 0; }
    }
    .blk { animation: dropBlk 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    .num { animation: fadeNum 12s ease-out infinite; }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <text x="34" y="40" font-size="14" font-weight="700" fill="${theme.muted}">github stats</text>
    ${isSample ? sampleBadge(width - 122, 22, theme) : ''}
    ${towers.join('\n    ')}
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderLanguagesCard({ data, isSample, theme }) {
  const width = 630;
  const height = 300;

  // Allocate exactly 100 squares across top 5 languages
  const topLangs = data.languages.slice(0, 5);
  const totalPct = topLangs.reduce((s, l) => s + l.percent, 0) || 1;
  let counts = topLangs.map((l) => Math.max(1, Math.round((l.percent / totalPct) * 100)));
  let sum = counts.reduce((a, b) => a + b, 0);
  if (counts.length > 0 && sum !== 100) {
    counts[0] += 100 - sum;
  }

  const palette = [theme.primary, theme.secondary, '#3FB950', '#F59E0B', '#EC4899'];
  const squareColors = [];
  topLangs.forEach((l, idx) => {
    const c = l.color || palette[idx % palette.length];
    for (let k = 0; k < counts[idx]; k++) squareColors.push(c);
  });
  while (squareColors.length < 100) squareColors.push(theme.squares[0]);

  const gridX = 42;
  const gridY = 68;
  const cell = 19;
  const cells = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const delay = (0.05 + i * 0.015).toFixed(3);
    cells.push(
      `<rect class="lang-sq" x="${gridX + c * cell}" y="${gridY + r * cell}" width="15" height="15" rx="3" fill="${squareColors[i]}" style="animation-delay:${delay}s"/>`
    );
  }

  const legend = topLangs.map((l, idx) => {
    const y = 84 + idx * 36;
    const color = l.color || palette[idx % palette.length];
    return `<g transform="translate(268, ${y})">
      <rect y="-11" width="14" height="14" rx="3.5" fill="${color}"/>
      <text x="24" y="1" font-size="14" font-weight="600" fill="${theme.text}">${esc(l.name)}</text>
      <text x="318" y="1" text-anchor="end" font-size="14" font-weight="700" fill="${theme.muted}">${counts[idx]}%</text>
    </g>`;
  });

  const textForFont = `top languages Sample data ${topLangs.map((l, i) => `${l.name} ${counts[i]}%`).join(' ')}`;
  const styles = `
    @keyframes langPop {
      0%, 3% { opacity: 0.1; transform: scale(0.6); }
      12%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0.1; transform: scale(0.6); }
    }
    .lang-sq { transform-box: fill-box; transform-origin: center; animation: langPop 12s ease-out infinite; }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <text x="34" y="40" font-size="14" font-weight="700" fill="${theme.muted}">top languages</text>
    ${isSample ? sampleBadge(width - 122, 22, theme) : ''}
    ${cells.join('\n    ')}
    ${legend.join('\n    ')}
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderStreakCard({ data, isSample, theme }) {
  const width = 1280;
  const height = 290;
  const weeks = data.streak.weeks.slice(-52);
  const longestSet = new Set(data.streak.longest.dates || []);

  const lvlMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  const gridX = 44;
  const gridY = 74;
  const step = 15;
  const squares = [];
  let streakIdx = 0;

  weeks.forEach((w, wi) => {
    w.contributionDays.forEach((d, di) => {
      const x = gridX + wi * step;
      const y = gridY + di * step;
      const isStreak = longestSet.has(d.date);
      const lvl = lvlMap[d.contributionLevel] ?? (d.contributionCount > 0 ? 2 : 0);

      if (isStreak) {
        const delay = (0.45 + streakIdx * 0.05).toFixed(3);
        streakIdx++;
        squares.push(
          `<rect class="streak-sq" x="${x}" y="${y}" width="12" height="12" rx="2.5" fill="${theme.secondary}" style="animation-delay:${delay}s"/>`
        );
      } else {
        const delay = (wi * 0.008).toFixed(3);
        squares.push(
          `<rect class="cal-sq" x="${x}" y="${y}" width="12" height="12" rx="2.5" fill="${theme.squares[Math.min(3, lvl)]}" style="animation-delay:${delay}s"/>`
        );
      }
    });
  });

  const statX = 870;
  const cur = data.streak.current;
  const lng = data.streak.longest;
  const curRange = cur.start && cur.end ? `${cur.start} → ${cur.end}` : 'No active streak';
  const lngRange = lng.start && lng.end ? `${lng.start} → ${lng.end}` : '—';

  const textForFont = `contribution streak Sample data Total Contributions Current Streak Longest Streak ${data.streak.totalContributions} ${cur.count} days ${lng.count} days ${curRange} ${lngRange}`;
  const styles = `
    @keyframes calIn {
      0%, 3% { opacity: 0.12; }
      12%, 86% { opacity: 1; }
      94%, 100% { opacity: 0.12; }
    }
    @keyframes streakLit {
      0%, 10% { opacity: 0.25; transform: scale(0.8); }
      20%, 86% { opacity: 1; transform: scale(1.08); }
      94%, 100% { opacity: 0.25; transform: scale(0.8); }
    }
    .cal-sq { animation: calIn 12s ease-out infinite; }
    .streak-sq { transform-box: fill-box; transform-origin: center; animation: streakLit 12s ease-out infinite; }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <text x="44" y="42" font-size="14" font-weight="700" fill="${theme.muted}">contribution streak</text>
    ${isSample ? sampleBadge(width - 136, 22, theme) : ''}
    ${squares.join('\n    ')}
    <line x1="844" y1="68" x2="844" y2="246" stroke="${theme.border}" stroke-width="1.5"/>
    <g transform="translate(${statX}, 84)">
      <text font-size="12" font-weight="600" fill="${theme.muted}">Total Contributions</text>
      <text y="28" font-size="24" font-weight="700" fill="${theme.text}">${data.streak.totalContributions}</text>
      <text y="66" font-size="12" font-weight="600" fill="${theme.muted}">Current Streak</text>
      <text y="94" font-size="22" font-weight="700" fill="${theme.primary}">${cur.count} days <tspan font-size="11" font-weight="400" fill="${theme.muted}">(${esc(curRange)})</tspan></text>
      <text y="132" font-size="12" font-weight="600" fill="${theme.muted}">Longest Streak</text>
      <text y="160" font-size="22" font-weight="700" fill="${theme.secondary}">${lng.count} days <tspan font-size="11" font-weight="400" fill="${theme.muted}">(${esc(lngRange)})</tspan></text>
    </g>
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderProjectsHeadingCard({ theme }) {
  const width = 1280;
  const height = 68;
  const textForFont = 'featured projects // 4 selected builds';
  const styles = `
    @keyframes pulseSq {
      0%, 10% { opacity: 0.3; }
      20%, 86% { opacity: 1; }
      94%, 100% { opacity: 0.3; }
    }
    .p-sq { animation: pulseSq 12s ease-in-out infinite; }
  `;
  const body = `
    ${cardFrame(width, height, theme)}
    <rect class="p-sq" x="34" y="27" width="14" height="14" rx="3" fill="${theme.primary}"/>
    <rect class="p-sq" x="52" y="27" width="14" height="14" rx="3" fill="${theme.secondary}" style="animation-delay:0.15s"/>
    <text x="80" y="39" font-size="15" font-weight="700" fill="${theme.text}">featured projects <tspan fill="${theme.muted}" font-weight="400">// 4 selected builds</tspan></text>
  `;
  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderProjectCard({ project, index, theme }) {
  const width = 630;
  const height = 190;
  const descLines = wrapText(project.description, 52).slice(0, 2);

  let tagX = 34;
  const tagEls = project.tags.slice(0, 3).map((tag) => {
    const w = tag.length * 7.4 + 20;
    const el = `<g transform="translate(${tagX}, 138)">
      <rect width="${w}" height="24" rx="6" fill="${theme.tile}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${w / 2}" y="16" text-anchor="middle" font-size="11" font-weight="600" fill="${theme.muted}">${esc(tag)}</text>
    </g>`;
    tagX += w + 8;
    return el;
  });

  const delay = (index * 0.14).toFixed(2);
  const textForFont = `${project.name} ${descLines.join(' ')} ${project.language} ${project.tags.join(' ')}`;
  const styles = `
    @keyframes cardIn {
      0%, 4% { opacity: 0.2; transform: translateY(6px); }
      14%, 86% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0.2; transform: translateY(6px); }
    }
    .proj-inner { animation: cardIn 12s ease-out infinite; }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <g class="proj-inner" style="animation-delay:${delay}s">
      <rect x="34" y="30" width="12" height="12" rx="3" fill="${theme.primary}"/>
      <text x="56" y="41" font-size="18" font-weight="700" fill="${theme.text}">${esc(project.name)}</text>
      <text x="34" y="76" font-size="13" font-weight="400" fill="${theme.muted}">${esc(descLines[0] || '')}</text>
      ${descLines[1] ? `<text x="34" y="96" font-size="13" font-weight="400" fill="${theme.muted}">${esc(descLines[1])}</text>` : ''}
      <circle cx="516" cy="36" r="5" fill="${project.languageColor || theme.secondary}"/>
      <text x="528" y="40" font-size="12" font-weight="600" fill="${theme.muted}">${esc(project.language)}</text>
      ${tagEls.join('\n      ')}
    </g>
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderLinkCard({ link, index, theme }) {
  const width = 305;
  const height = 84;
  const iconColor = index % 2 === 0 ? theme.primary : theme.secondary;
  const icon = getIconSvg(link.icon, iconColor);
  const delay = (index * 0.12).toFixed(2);
  const textForFont = `${link.label} ${link.handle}`;
  const styles = `
    @keyframes btnPop {
      0%, 4% { opacity: 0.25; transform: scale(0.95); }
      14%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0.25; transform: scale(0.95); }
    }
    .btn-in { transform-box: fill-box; transform-origin: center; animation: btnPop 12s ease-out infinite; }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <g class="btn-in" style="animation-delay:${delay}s">
      <rect x="20" y="20" width="44" height="44" rx="10" fill="${theme.tile}" stroke="${theme.border}" stroke-width="1"/>
      <g transform="translate(30, 30)">${icon}</g>
      <text x="78" y="38" font-size="14" font-weight="700" fill="${theme.text}">${esc(link.label)}</text>
      <text x="78" y="57" font-size="12" font-weight="400" fill="${theme.muted}">${esc(link.handle)}</text>
    </g>
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}

export async function renderFooterCard({ theme }) {
  const width = 1280;
  const height = 108;
  const barCount = 32;
  const barX = 310;
  const barY = 46;
  const squares = [];

  for (let i = 0; i < barCount; i++) {
    const delay = (0.1 + i * 0.035).toFixed(3);
    const fill = i >= barCount - 6 ? theme.secondary : theme.primary;
    squares.push(
      `<rect class="bar-sq" x="${barX + i * 18}" y="${barY}" width="14" height="14" rx="3" fill="${fill}" style="animation-delay:${delay}s"/>`
    );
  }

  const textForFont = '$ git push origin main Everything up-to-date';
  const styles = `
    @keyframes barFill {
      0%, 4% { opacity: 0.12; transform: scale(0.75); }
      14%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0.12; transform: scale(0.75); }
    }
    @keyframes doneMsg {
      0%, 16% { opacity: 0; }
      24%, 86% { opacity: 1; }
      94%, 100% { opacity: 0; }
    }
    .bar-sq { transform-box: fill-box; transform-origin: center; animation: barFill 12s ease-out infinite; }
    .done-msg { animation: doneMsg 12s ease-out infinite; }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <text x="44" y="58" font-size="15" font-weight="700" fill="${theme.text}"><tspan fill="${theme.primary}">$</tspan> git push origin main</text>
    ${squares.join('\n    ')}
    <text class="done-msg" x="1236" y="58" text-anchor="end" font-size="14" font-weight="700" fill="${theme.secondary}">Everything up-to-date</text>
  `;

  return wrapSvg({ width, height, textForFont, styles, body });
}
