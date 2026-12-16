import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface RenderedPdfPage {
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
}

export interface PdfDocHandle {
  readonly numPages: number;
  readonly renderPreviewDataUrl: (pageNumber: number, maxWidth?: number) => Promise<string>;
  readonly renderPageToBlob: (pageNumber: number, scale?: number) => Promise<RenderedPdfPage>;
  readonly destroy: () => Promise<void>;
}

async function renderPageToCanvas(
  doc: PDFDocumentProxy,
  pageNumber: number,
  options: { maxWidth?: number; scale?: number }
): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = options.maxWidth
    ? Math.min(2, options.maxWidth / Math.max(1, baseViewport.width))
    : options.scale ?? 1.8;

  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D context for PDF rendering');
  }

  // White paper background so transparent PDFs render crisply
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return canvas;
}

export async function openPdfDocument(file: File): Promise<PdfDocHandle> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const doc = await loadingTask.promise;

  return {
    numPages: doc.numPages,

    async renderPreviewDataUrl(pageNumber: number, maxWidth = 340): Promise<string> {
      const canvas = await renderPageToCanvas(doc, pageNumber, { maxWidth });
      return canvas.toDataURL('image/webp', 0.86);
    },

    async renderPageToBlob(pageNumber: number, scale = 1.8): Promise<RenderedPdfPage> {
      const canvas = await renderPageToCanvas(doc, pageNumber, { scale });
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error('Failed to encode PDF page'));
          },
          'image/webp',
          0.9
        );
      });
      return {
        blob,
        width: canvas.width,
        height: canvas.height,
      };
    },

    async destroy(): Promise<void> {
      await doc.cleanup();
      await loadingTask.destroy();
    },
  };
}
