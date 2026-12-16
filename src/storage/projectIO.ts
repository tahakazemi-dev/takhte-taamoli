import { BRAND } from '@/config/brand';
import { renderBoardPage } from '@/engine/renderer';
import type { BoardPage, ImageObjectData } from '@/types/board';
import { widgetRegistry } from '@/widgets/registry';
import { loadAssetBlob, saveAssetBlob } from './indexedDb';

interface ExportedProjectPayload {
  readonly appId: string;
  readonly version: number;
  readonly savedAt: number;
  readonly activePageIndex: number;
  readonly pages: BoardPage[];
  readonly assets: Record<string, string>;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode blob as data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export function collectPageImageKeys(page: BoardPage): string[] {
  const keys = new Set<string>();
  if (page.background.kind === 'preset') {
    keys.add(page.background.path);
  } else if (page.background.kind === 'custom') {
    keys.add(`asset:${page.background.assetId}`);
  }

  for (const obj of page.objects) {
    if (obj.type === 'sticker' && typeof obj.data.path === 'string') {
      keys.add(obj.data.path);
    } else if (obj.type === 'image') {
      const data = obj.data as unknown as ImageObjectData;
      if (data.assetId) {
        keys.add(`asset:${data.assetId}`);
      }
    } else {
      const widgetKeys = widgetRegistry.get(obj.type)?.getAssetKeys?.(obj);
      if (widgetKeys) {
        for (const key of widgetKeys) {
          keys.add(key);
        }
      }
    }
  }

  return Array.from(keys);
}

export async function exportPageAsPng(
  page: BoardPage,
  options: {
    showWatermark: boolean;
    pageNumber: number;
    loadImage: (key: string) => Promise<HTMLImageElement | null>;
  }
): Promise<void> {
  const keys = collectPageImageKeys(page);
  const loadedEntries = await Promise.all(
    keys.map(async (k) => [k, await options.loadImage(k)] as const)
  );
  const imgMap = new Map<string, HTMLImageElement>();
  for (const [key, img] of loadedEntries) {
    if (img) imgMap.set(key, img);
  }

  const canvas = document.createElement('canvas');
  canvas.width = page.width * 2;
  canvas.height = page.height * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create 2D context for PNG export');
  }

  ctx.scale(2, 2);
  renderBoardPage(ctx, page, {
    getImage: (k) => imgMap.get(k) ?? null,
    selection: null,
    showWatermark: options.showWatermark,
    forExport: true,
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('PNG export failed'));
    }, 'image/png');
  });

  triggerDownload(blob, `${BRAND.exportPrefix}-page-${options.pageNumber}.png`);
}

export async function exportProjectJson(
  pages: readonly BoardPage[],
  activePageIndex: number
): Promise<void> {
  const assetIds = new Set<string>();
  for (const page of pages) {
    if (page.background.kind === 'custom') {
      assetIds.add(page.background.assetId);
    }
    for (const obj of page.objects) {
      if (obj.type === 'image') {
        const data = obj.data as unknown as ImageObjectData;
        if (data.assetId) assetIds.add(data.assetId);
      }
    }
  }

  const assets: Record<string, string> = {};
  for (const id of assetIds) {
    const blob = await loadAssetBlob(id);
    if (blob) {
      assets[id] = await blobToDataUrl(blob);
    }
  }

  const payload: ExportedProjectPayload = {
    appId: BRAND.projectAppId,
    version: 2,
    savedAt: Date.now(),
    activePageIndex,
    pages: pages.map((p) => ({ ...p })),
    assets,
  };

  const jsonBlob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  triggerDownload(jsonBlob, `${BRAND.exportPrefix}-project.json`);
}

export async function importProjectJson(
  file: File
): Promise<{ pages: BoardPage[]; activePageIndex: number }> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<ExportedProjectPayload>;

  if (!parsed || !Array.isArray(parsed.pages) || parsed.pages.length === 0) {
    throw new Error('فایل پروژه معتبر نیست یا صفحه‌ای ندارد.');
  }

  if (parsed.assets && typeof parsed.assets === 'object') {
    for (const [id, dataUrl] of Object.entries(parsed.assets)) {
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
        const blob = await dataUrlToBlob(dataUrl);
        await saveAssetBlob(id, blob);
      }
    }
  }

  const safeIndex =
    typeof parsed.activePageIndex === 'number'
      ? Math.max(0, Math.min(parsed.pages.length - 1, parsed.activePageIndex))
      : 0;

  return {
    pages: parsed.pages,
    activePageIndex: safeIndex,
  };
}
