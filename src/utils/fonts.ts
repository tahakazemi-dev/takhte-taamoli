import { FONTS, assetUrl } from '@/config/assets.manifest';
import type { FontId } from '@/types/board';

export const DEFAULT_FONT_ID: FontId = 'F2';

const loadedFonts = new Set<FontId>([DEFAULT_FONT_ID]);
const inFlight = new Map<FontId, Promise<void>>();

/**
 * Lazy-load non-default Persian fonts (F1, F3, L) on demand using FontFace API.
 * F2 (کودک) is preloaded via CSS @font-face with font-display: swap.
 */
export function ensureFontLoaded(fontId: FontId): Promise<void> {
  if (loadedFonts.has(fontId)) {
    return Promise.resolve();
  }

  const pending = inFlight.get(fontId);
  if (pending) {
    return pending;
  }

  const fontMeta = FONTS.find((f) => f.id === fontId);
  if (!fontMeta) {
    return Promise.reject(new Error(`Unknown font id: ${fontId}`));
  }

  const url = assetUrl(fontMeta.path);
  const promise = (async () => {
    const face = new FontFace(fontMeta.id, `url("${url}") format("woff2")`, {
      display: 'swap',
    });
    const loadedFace = await face.load();
    document.fonts.add(loadedFace);
    loadedFonts.add(fontId);
  })().finally(() => {
    inFlight.delete(fontId);
  });

  inFlight.set(fontId, promise);
  return promise;
}

export function isFontLoaded(fontId: FontId): boolean {
  return loadedFonts.has(fontId);
}
