import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import wawoff2 from 'wawoff2';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE_HTML = 'c:\\Users\\TahaToi\\Downloads\\تخته تعاملی نسخه4.html';
const PUBLIC_ASSETS = path.join(ROOT, 'public', 'assets');
const MANIFEST_PATH = path.join(ROOT, 'src', 'config', 'assets.manifest.ts');

const FONT_META = {
  F1: { name: 'فرهنگ', file: 'F1.woff2' },
  F2: { name: 'کودک', file: 'F2.woff2' },
  F3: { name: 'فراز', file: 'F3.woff2' },
  L: { name: 'لیانا', file: 'L.woff2' },
};

function decodeDataUrl(dataUrl) {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) throw new Error('Invalid data URL');
  return Buffer.from(dataUrl.slice(comma + 1), 'base64');
}

function extractBalancedArray(html, marker) {
  const start = html.indexOf(marker);
  if (start === -1) throw new Error(`Marker not found: ${marker}`);
  const openBracket = html.indexOf('[', start);
  let depth = 0;
  let inStr = false;
  let quote = '';
  let escaped = false;

  for (let i = openBracket; i < html.length; i++) {
    const ch = html[i];
    if (inStr) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === quote) {
        inStr = false;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = true;
      quote = ch;
    } else if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0) {
        return html.slice(openBracket, i + 1);
      }
    }
  }
  throw new Error(`Unclosed array for marker: ${marker}`);
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

async function ensureDirs() {
  const dirs = [
    path.join(PUBLIC_ASSETS, 'fonts'),
    path.join(PUBLIC_ASSETS, 'bg'),
    path.join(PUBLIC_ASSETS, 'bg', 'thumbs'),
    path.join(PUBLIC_ASSETS, 'bgl'),
    path.join(PUBLIC_ASSETS, 'bgl', 'thumbs'),
    path.join(PUBLIC_ASSETS, 'stickers'),
    path.join(PUBLIC_ASSETS, 'stickers', 'thumbs'),
    path.join(PUBLIC_ASSETS, 'fingers'),
    path.join(PUBLIC_ASSETS, 'symmetry'),
    path.dirname(MANIFEST_PATH),
  ];
  await Promise.all(dirs.map((d) => fs.mkdir(d, { recursive: true })));
}

async function main() {
  console.log('Reading source HTML:', SOURCE_HTML);
  const html = await fs.readFile(SOURCE_HTML, 'utf8');
  await ensureDirs();

  const stats = {
    fonts: { count: 0, rawBytes: 0, optBytes: 0 },
    bg: { count: 0, rawBytes: 0, optBytes: 0, thumbBytes: 0 },
    bgl: { count: 0, rawBytes: 0, optBytes: 0, thumbBytes: 0 },
    stickers: { count: 0, rawBytes: 0, optBytes: 0, thumbBytes: 0 },
    fingers: { count: 0, rawBytes: 0, optBytes: 0 },
    symmetry: { count: 0, rawBytes: 0, optBytes: 0 },
  };

  // 1. Fonts (TTF -> WOFF2)
  const styleEnd = html.indexOf('</style>');
  const styleBlock = html.slice(0, styleEnd);
  const fontRegex = /@font-face\s*\{\s*font-family:\s*([A-Za-z0-9]+);\s*src:\s*url\((data:font\/ttf;base64,[^)]+)\);?\s*\}/g;
  const fontsManifest = [];
  let fontMatch;
  while ((fontMatch = fontRegex.exec(styleBlock)) !== null) {
    const id = fontMatch[1];
    const ttfBuf = decodeDataUrl(fontMatch[2]);
    const woff2Uint8 = await wawoff2.compress(ttfBuf);
    const woff2Buf = Buffer.from(woff2Uint8);
    const meta = FONT_META[id];
    if (!meta) throw new Error(`Unknown font id: ${id}`);

    const outPath = path.join(PUBLIC_ASSETS, 'fonts', meta.file);
    await fs.writeFile(outPath, woff2Buf);

    stats.fonts.count++;
    stats.fonts.rawBytes += ttfBuf.length;
    stats.fonts.optBytes += woff2Buf.length;

    fontsManifest.push({
      id,
      name: meta.name,
      path: `assets/fonts/${meta.file}`,
      rawBytes: ttfBuf.length,
      woff2Bytes: woff2Buf.length,
    });
  }

  // Order fonts consistently: F1, F2, F3, L
  const fontOrder = ['F1', 'F2', 'F3', 'L'];
  fontsManifest.sort((a, b) => fontOrder.indexOf(a.id) - fontOrder.indexOf(b.id));

  // 2. Portrait Backgrounds (BG)
  const bgCode = extractBalancedArray(html, 'const BG = [');
  const bgArray = Function(`"use strict"; return (${bgCode});`)();
  const bgManifest = [];
  for (let i = 0; i < bgArray.length; i++) {
    const rawBuf = decodeDataUrl(bgArray[i]);
    const filename = `bg-${pad2(i + 1)}.webp`;
    const outPath = path.join(PUBLIC_ASSETS, 'bg', filename);
    const thumbPath = path.join(PUBLIC_ASSETS, 'bg', 'thumbs', filename);

    const image = sharp(rawBuf);
    const meta = await image.metadata();
    const optBuf = await sharp(rawBuf).webp({ quality: 82, effort: 4 }).toBuffer();
    const thumbBuf = await sharp(rawBuf)
      .resize({ width: 140, withoutEnlargement: true })
      .webp({ quality: 70, effort: 4 })
      .toBuffer();

    await Promise.all([fs.writeFile(outPath, optBuf), fs.writeFile(thumbPath, thumbBuf)]);

    stats.bg.count++;
    stats.bg.rawBytes += rawBuf.length;
    stats.bg.optBytes += optBuf.length;
    stats.bg.thumbBytes += thumbBuf.length;

    bgManifest.push({
      id: `bg-${pad2(i + 1)}`,
      path: `assets/bg/${filename}`,
      thumbPath: `assets/bg/thumbs/${filename}`,
      width: meta.width ?? 736,
      height: meta.height ?? 1104,
    });
  }

  // 3. Landscape Backgrounds (BGL)
  const bglCode = extractBalancedArray(html, 'const BGL = [');
  const bglArray = Function(`"use strict"; return (${bglCode});`)();
  const bglManifest = [];
  for (let i = 0; i < bglArray.length; i++) {
    const rawBuf = decodeDataUrl(bglArray[i]);
    const filename = `bgl-${pad2(i + 1)}.webp`;
    const outPath = path.join(PUBLIC_ASSETS, 'bgl', filename);
    const thumbPath = path.join(PUBLIC_ASSETS, 'bgl', 'thumbs', filename);

    const meta = await sharp(rawBuf).metadata();
    const optBuf = await sharp(rawBuf).webp({ quality: 82, effort: 4 }).toBuffer();
    const thumbBuf = await sharp(rawBuf)
      .resize({ width: 160, withoutEnlargement: true })
      .webp({ quality: 70, effort: 4 })
      .toBuffer();

    await Promise.all([fs.writeFile(outPath, optBuf), fs.writeFile(thumbPath, thumbBuf)]);

    stats.bgl.count++;
    stats.bgl.rawBytes += rawBuf.length;
    stats.bgl.optBytes += optBuf.length;
    stats.bgl.thumbBytes += thumbBuf.length;

    bglManifest.push({
      id: `bgl-${pad2(i + 1)}`,
      path: `assets/bgl/${filename}`,
      thumbPath: `assets/bgl/thumbs/${filename}`,
      width: meta.width ?? 1104,
      height: meta.height ?? 736,
    });
  }

  // 4. Stickers (PICS)
  const picsCode = extractBalancedArray(html, 'const PICS = [');
  const picsArray = Function(`"use strict"; return (${picsCode});`)();
  const stickersManifest = [];
  for (let i = 0; i < picsArray.length; i++) {
    const [dataUrl, w, h] = picsArray[i];
    const rawBuf = decodeDataUrl(dataUrl);
    const filename = `st-${pad2(i + 1)}.webp`;
    const outPath = path.join(PUBLIC_ASSETS, 'stickers', filename);
    const thumbPath = path.join(PUBLIC_ASSETS, 'stickers', 'thumbs', filename);

    const optBuf = await sharp(rawBuf)
      .webp({ quality: 84, alphaQuality: 90, effort: 4 })
      .toBuffer();
    const thumbBuf = await sharp(rawBuf)
      .resize({ width: 96, height: 96, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 75, alphaQuality: 85, effort: 4 })
      .toBuffer();

    await Promise.all([fs.writeFile(outPath, optBuf), fs.writeFile(thumbPath, thumbBuf)]);

    stats.stickers.count++;
    stats.stickers.rawBytes += rawBuf.length;
    stats.stickers.optBytes += optBuf.length;
    stats.stickers.thumbBytes += thumbBuf.length;

    stickersManifest.push({
      id: `st-${pad2(i + 1)}`,
      path: `assets/stickers/${filename}`,
      thumbPath: `assets/stickers/thumbs/${filename}`,
      width: w,
      height: h,
    });
  }

  // 5. Finger Counting Images (FGI)
  const fgiCode = extractBalancedArray(html, 'const FGI = [');
  const fgiArray = Function(`"use strict"; return (${fgiCode});`)();
  const fingersManifest = [];
  for (let i = 1; i < fgiArray.length; i++) {
    const [dataUrl, w, h, scale] = fgiArray[i];
    const rawBuf = decodeDataUrl(dataUrl);
    const filename = `finger-${pad2(i)}.webp`;
    const outPath = path.join(PUBLIC_ASSETS, 'fingers', filename);

    const optBuf = await sharp(rawBuf)
      .webp({ nearLossless: true, quality: 85, alphaQuality: 100, effort: 4 })
      .toBuffer();
    await fs.writeFile(outPath, optBuf);

    stats.fingers.count++;
    stats.fingers.rawBytes += rawBuf.length;
    stats.fingers.optBytes += optBuf.length;

    fingersManifest.push({
      count: i,
      path: `assets/fingers/${filename}`,
      width: w,
      height: h,
      scale,
    });
  }

  // 6. Folding Symmetry Images (SFI)
  const sfiCode = extractBalancedArray(html, 'const SFI = [');
  const sfiArray = Function(`"use strict"; return (${sfiCode});`)();
  const symmetryLabels = ['خرچنگ', 'خرس', 'هشت‌پا', 'پروانه', 'زرافه', 'لاک‌پشت', 'دختر'];
  const symmetryManifest = [];
  for (let i = 0; i < sfiArray.length; i++) {
    const { s: dataUrl, w, h } = sfiArray[i];
    const rawBuf = decodeDataUrl(dataUrl);
    const filename = `sym-${pad2(i + 1)}.webp`;
    const outPath = path.join(PUBLIC_ASSETS, 'symmetry', filename);

    const optBuf = await sharp(rawBuf)
      .webp({ quality: 85, alphaQuality: 95, effort: 4 })
      .toBuffer();
    await fs.writeFile(outPath, optBuf);

    stats.symmetry.count++;
    stats.symmetry.rawBytes += rawBuf.length;
    stats.symmetry.optBytes += optBuf.length;

    symmetryManifest.push({
      id: `sym-${pad2(i + 1)}`,
      label: symmetryLabels[i] ?? `شکل ${i + 1}`,
      path: `assets/symmetry/${filename}`,
      width: w,
      height: h,
    });
  }

  // 7. Generate TypeScript manifest
  const manifestSource = `// Auto-generated by scripts/extract-assets.mjs — do not edit manually.
import type { FontId } from '@/types/board';

export interface FontAsset {
  readonly id: FontId;
  readonly name: string;
  readonly path: string;
  readonly rawBytes: number;
  readonly woff2Bytes: number;
}

export interface BackgroundAsset {
  readonly id: string;
  readonly path: string;
  readonly thumbPath: string;
  readonly width: number;
  readonly height: number;
}

export interface StickerAsset {
  readonly id: string;
  readonly path: string;
  readonly thumbPath: string;
  readonly width: number;
  readonly height: number;
}

export interface FingerAsset {
  readonly count: number;
  readonly path: string;
  readonly width: number;
  readonly height: number;
  readonly scale: number;
}

export interface SymmetryImageAsset {
  readonly id: string;
  readonly label: string;
  readonly path: string;
  readonly width: number;
  readonly height: number;
}

/** Resolve a relative asset path so it works both on root and GitHub Pages subpaths. */
export function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : \`\${base}/\`;
  const cleanRel = relativePath.replace(/^\\/+/, '');
  return \`\${normalizedBase}\${cleanRel}\`;
}

export const FONTS: readonly FontAsset[] = ${JSON.stringify(fontsManifest, null, 2)};

export const PORTRAIT_BACKGROUNDS: readonly BackgroundAsset[] = ${JSON.stringify(bgManifest, null, 2)};

export const LANDSCAPE_BACKGROUNDS: readonly BackgroundAsset[] = ${JSON.stringify(bglManifest, null, 2)};

export const STICKERS: readonly StickerAsset[] = ${JSON.stringify(stickersManifest, null, 2)};

export const FINGER_IMAGES: readonly FingerAsset[] = ${JSON.stringify(fingersManifest, null, 2)};

export const SYMMETRY_IMAGES: readonly SymmetryImageAsset[] = ${JSON.stringify(symmetryManifest, null, 2)};
`;

  await fs.writeFile(MANIFEST_PATH, manifestSource, 'utf8');

  console.log('\n=== Asset Extraction Summary ===');
  console.log(JSON.stringify({ stats, fontsManifest }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
