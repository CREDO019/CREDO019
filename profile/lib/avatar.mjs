import path from 'node:path';
import sharp from 'sharp';

/**
 * Removes the light studio background via edge-seeded flood fill
 * (keeping the white shirt chest area untouched) and composites the
 * portrait onto a dark or light studio backdrop with rim lighting.
 */
export async function buildStudioAvatar(rootDir, avatarFile, themeName) {
  const fullPath = path.resolve(rootDir, avatarFile);
  const meta = await sharp(fullPath).metadata();
  const minDim = Math.min(meta.width, meta.height);
  const cropSize = Math.round(minDim * 0.92);
  const left = Math.round((meta.width - cropSize) / 2);
  const top = Math.max(0, Math.round((meta.height - cropSize) * 0.14));

  const size = 320;
  const { data, info } = await sharp(fullPath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(size, size, { fit: 'cover' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const bg = new Uint8Array(w * h);
  const queue = [];

  const isBgCandidate = (idx) => {
    const r = data[idx * 4];
    const g = data[idx * 4 + 1];
    const b = data[idx * 4 + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return min > 214 && max - min < 28;
  };

  const push = (x, y) => {
    const idx = y * w + x;
    if (!bg[idx] && isBgCandidate(idx)) {
      bg[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < w; x++) push(x, 0);
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Feather & defringe hair/skin boundary pixels against dark studio background
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (bg[idx]) {
        data[idx * 4 + 3] = 0;
        continue;
      }
      let bgNeighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && bg[ny * w + nx]) {
            bgNeighbors++;
          }
        }
      }
      if (bgNeighbors > 0) {
        const lum = (data[idx * 4] + data[idx * 4 + 1] + data[idx * 4 + 2]) / 3;
        if (lum > 185) {
          data[idx * 4 + 3] = Math.max(25, Math.round(255 - bgNeighbors * 42));
        } else {
          data[idx * 4 + 3] = Math.max(120, Math.round(255 - bgNeighbors * 18));
        }
      }
    }
  }

  const isDark = themeName === 'dark';
  const c1 = isDark ? '#0D1526' : '#EBF3FF';
  const c2 = isDark ? '#19132E' : '#F3EBFF';
  const g1 = isDark ? '#58A6FF' : '#2F81F7';
  const g2 = isDark ? '#A855F7' : '#8250DF';
  const gOpacity1 = isDark ? '0.42' : '0.28';
  const gOpacity2 = isDark ? '0.20' : '0.16';

  const backdropSvg = Buffer.from(`<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="b" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
      <radialGradient id="r1" cx="50%" cy="42%" r="48%">
        <stop offset="0%" stop-color="${g1}" stop-opacity="${gOpacity1}"/>
        <stop offset="65%" stop-color="${g2}" stop-opacity="${gOpacity2}"/>
        <stop offset="100%" stop-color="${c1}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${size}" height="${size}" fill="url(#b)"/>
    <rect width="${size}" height="${size}" fill="url(#r1)"/>
  </svg>`);

  const fgBuf = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  const finalBuf = await sharp(backdropSvg)
    .composite([{ input: fgBuf }])
    .png({ compressionLevel: 9 })
    .toBuffer();

  return finalBuf.toString('base64');
}
