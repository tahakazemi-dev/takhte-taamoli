import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const ICONS_DIR = path.join(ROOT, 'public', 'icons');
const SVG_PATH = path.join(ICONS_DIR, 'app-icon.svg');

async function generateIcons() {
  const svgBuffer = await fs.readFile(SVG_PATH);

  await Promise.all([
    sharp(svgBuffer).resize(192, 192).png({ compressionLevel: 9 }).toFile(path.join(ICONS_DIR, 'icon-192.png')),
    sharp(svgBuffer).resize(512, 512).png({ compressionLevel: 9 }).toFile(path.join(ICONS_DIR, 'icon-512.png')),
    sharp(svgBuffer).resize(180, 180).png({ compressionLevel: 9 }).toFile(path.join(ICONS_DIR, 'apple-touch-icon.png')),
  ]);

  // Maskable icon with solid #2563eb bleed background and centered 384x384 inner artwork
  const innerPng = await sharp(svgBuffer).resize(384, 384).png().toBuffer();
  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 37, g: 99, b: 235, alpha: 1 },
    },
  })
    .composite([{ input: innerPng, top: 64, left: 64 }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(ICONS_DIR, 'icon-maskable-512.png'));

  console.log('Generated PWA icons in public/icons/: icon-192.png, icon-512.png, apple-touch-icon.png, icon-maskable-512.png');
}

generateIcons().catch((err) => {
  console.error(err);
  process.exit(1);
});
