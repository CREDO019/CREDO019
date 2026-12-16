import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { THEMES } from './lib/theme.mjs';
import { getSampleData } from './lib/sample-data.mjs';
import {
  renderHeaderCard,
  renderAboutCard,
  renderStackCard,
  renderStatsCard,
  renderLanguagesCard,
  renderStreakCard,
  renderProjectsHeadingCard,
  renderProjectCard,
  renderLinkCard,
  renderFooterCard,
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

// Build 40x40 portrait grid from avatar.jpg
async function buildAvatarGrid(avatarFile) {
  const fullPath = path.resolve(rootDir, avatarFile);
  const meta = await sharp(fullPath).metadata();
  const minDim = Math.min(meta.width, meta.height);
  const cropSize = Math.round(minDim * 0.84);
  const left = Math.round((meta.width - cropSize) / 2);
  const top = Math.max(0, Math.round((meta.height - cropSize) * 0.25));

  const { data: pixels } = await sharp(fullPath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(40, 40, { fit: 'cover' })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const grid = [];
  for (let r = 0; r < 40; r++) {
    const row = [];
    for (let c = 0; c < 40; c++) {
      const lum = pixels[r * 40 + c];
      if (lum >= 232) {
        row.push(0); // Plain background -> empty square
      } else {
        const shade = Math.min(6, Math.max(1, Math.floor((lum / 232) * 6) + 1));
        row.push(shade);
      }
    }
    grid.push(row);
  }
  return grid;
}

function validateSvg(name, svg) {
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
}

await fs.mkdir(cardsDir, { recursive: true });
const avatarGrid = await buildAvatarGrid(config.avatar);

const generated = [];
for (const themeName of ['dark', 'light']) {
  const theme = THEMES[themeName];
  const files = {
    [`header-${themeName}.svg`]: await renderHeaderCard({ config, avatarGrid, theme }),
    [`about-${themeName}.svg`]: await renderAboutCard({ config, theme }),
    [`stack-${themeName}.svg`]: await renderStackCard({ config, theme }),
    [`stats-${themeName}.svg`]: await renderStatsCard({ data, isSample, theme }),
    [`languages-${themeName}.svg`]: await renderLanguagesCard({ data, isSample, theme }),
    [`streak-${themeName}.svg`]: await renderStreakCard({ data, isSample, theme }),
    [`projects-heading-${themeName}.svg`]: await renderProjectsHeadingCard({ theme }),
    [`footer-${themeName}.svg`]: await renderFooterCard({ theme }),
  };

  for (let i = 0; i < 4; i++) {
    const project = config.projects[i];
    if (project) {
      files[`project-${i + 1}-${themeName}.svg`] = await renderProjectCard({ project, index: i, theme });
    }
    const link = config.links[i];
    if (link) {
      files[`link-${i + 1}-${themeName}.svg`] = await renderLinkCard({ link, index: i, theme });
    }
  }

  for (const [filename, content] of Object.entries(files)) {
    validateSvg(filename, content);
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
  ${pictureTag('header', `${config.fullName} (@${config.username}) — ${config.role}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${config.fullName} as git log`, '100%')}
</p>

<p align="center">
  ${pictureTag('stack', `Tech stack: ${config.stack.join(', ')}`, '100%')}
</p>

<p align="center">
  ${pictureTag('stats', `GitHub stats for ${config.username}`, '49%')}
  ${pictureTag('languages', `Top programming languages for ${config.username}`, '49%')}
</p>

<p align="center">
  ${pictureTag('streak', `Contribution calendar and streak for ${config.username}`, '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Featured projects', '100%')}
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

<p align="center">
  ${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;

await fs.writeFile(path.join(rootDir, 'README.md'), readme, 'utf8');

// Local preview HTML showing dark & light at GitHub README width (896px)
function buildPreviewSection(themeName) {
  const bg = themeName === 'dark' ? '#0D1117' : '#FFFFFF';
  const fg = themeName === 'dark' ? '#E6EDF3' : '#1F2328';
  const border = themeName === 'dark' ? '#30363D' : '#D0D7DE';
  return `<section class="pane" style="background:${bg};color:${fg};border:1px solid ${border};">
    <div class="pane-label">${themeName.toUpperCase()} MODE (GitHub README width: 896px)</div>
    <div class="readme">
      <img src="./cards/header-${themeName}.svg" alt="Header" style="width:100%"/>
      <img src="./cards/about-${themeName}.svg" alt="About" style="width:100%"/>
      <img src="./cards/stack-${themeName}.svg" alt="Stack" style="width:100%"/>
      <div class="row-2">
        <img src="./cards/stats-${themeName}.svg" alt="Stats" style="width:49%"/>
        <img src="./cards/languages-${themeName}.svg" alt="Languages" style="width:49%"/>
      </div>
      <img src="./cards/streak-${themeName}.svg" alt="Streak" style="width:100%"/>
      <img src="./cards/projects-heading-${themeName}.svg" alt="Projects" style="width:100%"/>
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
      <img src="./cards/footer-${themeName}.svg" alt="Footer" style="width:100%"/>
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
