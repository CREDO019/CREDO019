import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { THEMES } from './lib/theme.mjs';
import { getSampleData } from './lib/sample-data.mjs';
import { buildStudioAvatar } from './lib/avatar.mjs';
import {
  renderHeroCard,
  renderAboutBento,
  renderStatsLangBento,
  renderStackBento,
  renderStreakBento,
  renderProjectBento,
  renderLinkBento,
  esc,
} from './lib/cards.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const dataPath = path.join(__dirname, 'data', 'github.json');
const cardsDir = path.join(__dirname, 'cards');

const config = JSON.parse(await fs.readFile(configPath, 'utf8'));

let data;
let isSample = false;
try {
  data = JSON.parse(await fs.readFile(dataPath, 'utf8'));
} catch {
  data = getSampleData(config.username);
  isSample = true;
}

async function validateSvg(name, svg) {
  const trimmed = svg.trim();
  if (!trimmed.startsWith('<svg') || !trimmed.endsWith('</svg>')) {
    throw new Error(`Invalid SVG wrapper in ${name}`);
  }
  if (/<script\b/i.test(trimmed)) {
    throw new Error(`Forbidden <script> tag in ${name}`);
  }
  const withoutXmlns = trimmed.replaceAll('xmlns="http://www.w3.org/2000/svg"', '');
  if (/https?:\/\//i.test(withoutXmlns)) {
    throw new Error(`External URL found in ${name}`);
  }
  await sharp(Buffer.from(trimmed)).metadata();
}

await fs.rm(cardsDir, { recursive: true, force: true });
await fs.mkdir(cardsDir, { recursive: true });

const generated = [];
for (const themeName of ['dark', 'light']) {
  const theme = THEMES[themeName];
  const avatarBase64 = await buildStudioAvatar(rootDir, config.avatar, themeName);

  const files = {
    [`hero-${themeName}.svg`]: await renderHeroCard({ config, avatarBase64, theme }),
    [`about-${themeName}.svg`]: await renderAboutBento({ config, theme }),
    [`overview-${themeName}.svg`]: await renderStatsLangBento({ data, isSample, theme }),
    [`stack-${themeName}.svg`]: await renderStackBento({ config, theme }),
    [`streak-${themeName}.svg`]: await renderStreakBento({ data, isSample, theme }),
  };

  for (let i = 0; i < 4; i++) {
    const project = config.projects[i];
    if (project) {
      files[`project-${i + 1}-${themeName}.svg`] = await renderProjectBento({ project, index: i, theme });
    }
    const link = config.links[i];
    if (link) {
      files[`link-${i + 1}-${themeName}.svg`] = await renderLinkBento({ link, index: i, theme });
    }
  }

  for (const [filename, content] of Object.entries(files)) {
    await validateSvg(filename, content);
    await fs.writeFile(path.join(cardsDir, filename), content, 'utf8');
    generated.push(filename);
  }
}

function pictureTag(baseName, alt, width) {
  return `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${baseName}-dark.svg" />
    <img src="./profile/cards/${baseName}-light.svg" alt="${esc(alt)}" width="${width}" />
  </picture>`;
}

const projectLinks = config.projects.slice(0, 4).map((p, i) =>
  `<a href="${esc(p.url)}">${pictureTag(`project-${i + 1}`, `${p.name} — ${p.description}`, '49%')}</a>`
);

const linkButtons = config.links.slice(0, 4).map((l, i) =>
  `<a href="${esc(l.url)}">${pictureTag(`link-${i + 1}`, `${l.label}: ${l.handle}`, '23%')}</a>`
);

const readme = `<p align="center">
  ${pictureTag('hero', `${config.fullName} (@${config.username}) — ${config.role}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${config.fullName} — recent logs`, '49%')}
  ${pictureTag('overview', `GitHub telemetry and language share for ${config.username}`, '49%')}
</p>

<p align="center">
  ${pictureTag('stack', `Engineering arsenal: ${config.stack.join(', ')}`, '100%')}
</p>

<p align="center">
  ${pictureTag('streak', `Contribution cadence for ${config.username}`, '100%')}
</p>

<p align="center">
  ${projectLinks[0]}
  ${projectLinks[1]}
</p>

<p align="center">
  ${projectLinks[2]}
  ${projectLinks[3]}
</p>

<p align="center">
  ${linkButtons.join('\n  ')}
</p>
`;

await fs.writeFile(path.join(rootDir, 'README.md'), readme, 'utf8');

function buildPreviewSection(themeName) {
  const bg = themeName === 'dark' ? '#0D1117' : '#FFFFFF';
  const fg = themeName === 'dark' ? '#E6EDF3' : '#1F2328';
  const border = themeName === 'dark' ? '#30363D' : '#D0D7DE';
  return `<section class="pane" style="background:${bg};color:${fg};border:1px solid ${border};">
    <div class="pane-label">${themeName.toUpperCase()} MODE (GitHub README width: 896px)</div>
    <div class="readme">
      <img src="./cards/hero-${themeName}.svg" alt="Hero" style="width:100%"/>
      <div class="row-2">
        <img src="./cards/about-${themeName}.svg" alt="About" style="width:49%"/>
        <img src="./cards/overview-${themeName}.svg" alt="Overview" style="width:49%"/>
      </div>
      <img src="./cards/stack-${themeName}.svg" alt="Stack" style="width:100%"/>
      <img src="./cards/streak-${themeName}.svg" alt="Streak" style="width:100%"/>
      <div class="row-2">
        <a href="${esc(config.projects[0].url)}"><img src="./cards/project-1-${themeName}.svg" alt="Project 1" style="width:100%"/></a>
        <a href="${esc(config.projects[1].url)}"><img src="./cards/project-2-${themeName}.svg" alt="Project 2" style="width:100%"/></a>
      </div>
      <div class="row-2">
        <a href="${esc(config.projects[2].url)}"><img src="./cards/project-3-${themeName}.svg" alt="Project 3" style="width:100%"/></a>
        <a href="${esc(config.projects[3].url)}"><img src="./cards/project-4-${themeName}.svg" alt="Project 4" style="width:100%"/></a>
      </div>
      <div class="row-4">
        ${config.links.slice(0, 4).map((l, i) => `<a href="${esc(l.url)}"><img src="./cards/link-${i + 1}-${themeName}.svg" alt="${esc(l.label)}" style="width:100%"/></a>`).join('')}
      </div>
    </div>
  </section>`;
}

const previewHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${esc(config.username)} — GitHub Profile Preview</title>
  <style>
    body { margin: 0; padding: 32px; background: #090C10; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 36px; align-items: center; }
    .pane { width: 896px; max-width: 100%; border-radius: 12px; padding: 28px; box-sizing: border-box; }
    .pane-label { font-size: 12px; font-weight: 700; letter-spacing: 0.08em; opacity: 0.7; margin-bottom: 16px; }
    .readme { display: flex; flex-direction: column; gap: 12px; }
    .row-2 { display: flex; justify-content: space-between; gap: 2%; }
    .row-2 > a { width: 49%; display: block; }
    .row-4 { display: flex; justify-content: space-between; gap: 2.6%; }
    .row-4 > a { width: 23%; display: block; }
    img { display: block; height: auto; }
  </style>
</head>
<body>
  ${buildPreviewSection('dark')}
  ${buildPreviewSection('light')}
</body>
</html>`;

await fs.writeFile(path.join(__dirname, 'preview.html'), previewHtml, 'utf8');
console.log(`Rendered & validated ${generated.length} SVG cards (${isSample ? 'sample data' : 'live GitHub data'}), README.md, and profile/preview.html.`);
