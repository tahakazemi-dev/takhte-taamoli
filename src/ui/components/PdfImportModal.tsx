import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { BoardController } from '@/engine';
import { IconClose, IconDownload, IconFolderOpen } from '@/ui/icons/Icons';
import { fa } from '@/utils/persian';
import { openPdfDocument, type PdfDocHandle, type RenderedPdfPage } from '@/widgets/pdfLoader';

interface PdfImportModalProps {
  readonly board: BoardController;
  readonly onClose: () => void;
}

const MAX_PAGES_PER_BATCH = 10;

export default function PdfImportModal({ board, onClose }: PdfImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<PdfDocHandle | null>(null);

  const [fileName, setFileName] = useState<string>('');
  const [numPages, setNumPages] = useState(0);
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(1);
  const [mode, setMode] = useState<'background' | 'image'>('background');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    return () => {
      void docRef.current?.destroy();
      docRef.current = null;
    };
  }, []);

  useEffect(() => {
    const doc = docRef.current;
    if (!doc || numPages === 0) return;

    let cancelled = false;
    void doc
      .renderPreviewDataUrl(startPage, 320)
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) setError('خطا در ساخت پیش‌نمایش صفحه PDF');
      });

    return () => {
      cancelled = true;
    };
  }, [numPages, startPage]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setLoading(true);
    setPreviewUrl('');

    try {
      await docRef.current?.destroy();
      const handle = await openPdfDocument(file);
      docRef.current = handle;
      setFileName(file.name);
      setNumPages(handle.numPages);
      setStartPage(1);
      setEndPage(Math.min(handle.numPages, 1));
    } catch {
      setError('باز کردن فایل PDF ناموفق بود. لطفاً یک فایل معتبر انتخاب کنید.');
      setNumPages(0);
    } finally {
      setLoading(false);
    }
  };

  const handleStartChange = (val: number) => {
    const safeStart = Math.max(1, Math.min(numPages, val));
    setStartPage(safeStart);
    setEndPage((prev) => Math.max(safeStart, Math.min(prev, safeStart + MAX_PAGES_PER_BATCH - 1)));
  };

  const handleEndChange = (val: number) => {
    const maxAllowed = Math.min(numPages, startPage + MAX_PAGES_PER_BATCH - 1);
    const safeEnd = Math.max(startPage, Math.min(maxAllowed, val));
    setEndPage(safeEnd);
  };

  const handleConfirmImport = async () => {
    const doc = docRef.current;
    if (!doc || numPages === 0 || importing) return;

    setImporting(true);
    setError('');
    try {
      const rendered: RenderedPdfPage[] = [];
      for (let p = startPage; p <= endPage; p++) {
        rendered.push(await doc.renderPageToBlob(p, 1.8));
      }
      await board.importPdfPages(rendered, mode);
      onClose();
    } catch {
      setError('خطا در افزودن صفحات PDF به تخته.');
    } finally {
      setImporting(false);
    }
  };

  const pageSpan = numPages > 0 ? endPage - startPage + 1 : 0;

  return (
    <div
      className="wb-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="افزودن فایل PDF"
      onClick={(e) => {
        if (e.target === e.currentTarget && !importing) {
          onClose();
        }
      }}
    >
      <div className="wb-modal-card">
        <div className="wb-modal-header">
          <h2 style={{ margin: 0, fontSize: 17 }}>افزودن کتاب یا کاربرگ PDF</h2>
          <button
            type="button"
            className="icon-btn"
            disabled={importing}
            onClick={onClose}
            aria-label="بستن"
          >
            <IconClose />
          </button>
        </div>

        <div className="wb-modal-body">
          <button
            type="button"
            disabled={loading || importing}
            onClick={() => fileInputRef.current?.click()}
            style={{ width: '100%' }}
          >
            <IconFolderOpen />
            <span>{fileName ? `فایل انتخاب‌شده: ${fileName}` : 'انتخاب فایل PDF از دستگاه'}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            onChange={(ev) => void handleFileChange(ev)}
          />

          {loading && (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--primary)' }}>
              در حال بارگذاری موتور PDF و خواندن صفحات...
            </p>
          )}

          {error && (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--danger)' }}>{error}</p>
          )}

          {numPages > 0 && (
            <>
              <div className="wb-pdf-controls">
                <label className="wb-pdf-field">
                  <span>از صفحه (کل: {fa(numPages)})</span>
                  <input
                    type="number"
                    min={1}
                    max={numPages}
                    value={startPage}
                    onChange={(e) => handleStartChange(Number(e.target.value) || 1)}
                  />
                </label>
                <label className="wb-pdf-field">
                  <span>تا صفحه (حداکثر {fa(MAX_PAGES_PER_BATCH)} صفحه)</span>
                  <input
                    type="number"
                    min={startPage}
                    max={Math.min(numPages, startPage + MAX_PAGES_PER_BATCH - 1)}
                    value={endPage}
                    onChange={(e) => handleEndChange(Number(e.target.value) || startPage)}
                  />
                </label>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={mode === 'background' ? 'is-active' : ''}
                  style={{ flex: 1 }}
                  onClick={() => setMode('background')}
                >
                  پس‌زمینه صفحه (کادر کامل)
                </button>
                <button
                  type="button"
                  className={mode === 'image' ? 'is-active' : ''}
                  style={{ flex: 1 }}
                  onClick={() => setMode('image')}
                >
                  تصویر قابل جابه‌جایی
                </button>
              </div>

              {previewUrl && (
                <div className="wb-pdf-preview-box">
                  <img src={previewUrl} alt={`پیش‌نمایش صفحه ${fa(startPage)}`} />
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    پیش‌نمایش صفحه {fa(startPage)}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="wb-modal-footer">
          <button type="button" disabled={importing} onClick={onClose}>
            انصراف
          </button>
          <button
            type="button"
            disabled={numPages === 0 || importing}
            onClick={() => void handleConfirmImport()}
            style={{
              background: 'var(--primary)',
              color: '#ffffff',
              borderColor: 'var(--primary)',
            }}
          >
            <IconDownload />
            <span>
              {importing
                ? 'در حال افزودن صفحات...'
                : `افزودن ${fa(pageSpan)} صفحه به تخته`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
