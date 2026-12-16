import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fontFilesDir = path.resolve(__dirname, '../../node_modules/@fontsource/jetbrains-mono/files');

const fontCache = new Map();

async function loadFont(filename) {
  if (!fontCache.has(filename)) {
    const buf = await fs.readFile(path.join(fontFilesDir, filename));
    fontCache.set(filename, buf);
  }
  return fontCache.get(filename);
}

/**
 * Subset JetBrains Mono (400 & 700) to only the characters used in a card,
 * including latin-ext when non-ASCII characters (e.g. Turkish) are present.
 */
export async function buildFontFaceCss(text) {
  const uniqueChars = [...new Set([...text])].join('');
  const hasNonAscii = /[^\x00-\x7F]/.test(uniqueChars);

  const subsets = [
    { weight: 400, file: 'jetbrains-mono-latin-400-normal.woff2' },
    { weight: 700, file: 'jetbrains-mono-latin-700-normal.woff2' },
  ];

  if (hasNonAscii) {
    subsets.push(
      { weight: 400, file: 'jetbrains-mono-latin-ext-400-normal.woff2' },
      { weight: 700, file: 'jetbrains-mono-latin-ext-700-normal.woff2' }
    );
  }

  const rules = await Promise.all(
    subsets.map(async ({ weight, file }) => {
      const raw = await loadFont(file);
      const sub = await subsetFont(raw, uniqueChars, { targetFormat: 'woff2' });
      const b64 = Buffer.from(sub).toString('base64');
      return `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
    })
  );

  return rules.join('\n');
}
