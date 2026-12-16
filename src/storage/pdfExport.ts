import { jsPDF } from 'jspdf';
import { BRAND } from '@/config/brand';
import { renderBoardPage } from '@/engine/renderer';
import type { BoardPage } from '@/types/board';
import { collectPageImageKeys } from './projectIO';

export async function exportPagesAsPdf(
  pages: readonly BoardPage[],
  options: {
    showWatermark: boolean;
    loadImage: (key: string) => Promise<HTMLImageElement | null>;
  }
): Promise<void> {
  if (pages.length === 0) return;

  let doc: jsPDF | null = null;

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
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
      throw new Error('Could not initialize 2D context for PDF export');
    }

    ctx.scale(2, 2);
    renderBoardPage(ctx, page, {
      getImage: (k) => imgMap.get(k) ?? null,
      selection: null,
      showWatermark: options.showWatermark,
      forExport: true,
    });

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const orientation: 'portrait' | 'landscape' =
      page.width > page.height ? 'landscape' : 'portrait';

    if (i === 0 || !doc) {
      doc = new jsPDF({
        orientation,
        unit: 'px',
        format: [page.width, page.height],
        hotfixes: ['px_scaling'],
      });
    } else {
      doc.addPage([page.width, page.height], orientation);
    }

    doc.addImage(dataUrl, 'JPEG', 0, 0, page.width, page.height, undefined, 'FAST');
  }

  if (doc) {
    const filename =
      pages.length === 1
        ? `${BRAND.exportPrefix}-page-1.pdf`
        : `${BRAND.exportPrefix}-pages.pdf`;
    doc.save(filename);
  }
}
