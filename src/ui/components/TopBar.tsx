import { useRef, type ChangeEvent } from 'react';
import { BRAND } from '@/config/brand';
import type { BoardController } from '@/engine';
import {
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconFolderOpen,
  IconInstall,
  IconMoon,
  IconPdf,
  IconPlus,
  IconRedo,
  IconSaveJson,
  IconSidebarToggle,
  IconSun,
  IconTrash,
  IconUndo,
  IconWifiOff,
  IconZoomIn,
  IconZoomOut,
} from '@/ui/icons/Icons';
import { fa } from '@/utils/persian';
import type { PwaStatus } from '@/utils/pwa';

interface TopBarProps {
  readonly board: BoardController;
  readonly pwa: PwaStatus;
  readonly onInstallClick: () => void;
}

export function TopBar({ board, pwa, onInstallClick }: TopBarProps) {
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const handleImportChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void board.importJson(file).catch(() => {
      window.alert('فایل پروژه معتبر نیست یا امکان باز کردن آن وجود ندارد.');
    });
  };

  const saveLabel =
    board.saveStatus === 'saving'
      ? 'در حال ذخیره...'
      : board.saveStatus === 'error'
        ? 'خطا در ذخیره'
        : 'ذخیره شد ✓';

  return (
    <header className="wb-topbar">
      <div className="wb-topbar-group">
        <button
          type="button"
          className={`icon-btn ${!board.sidebarCollapsed ? 'is-active' : ''}`}
          onClick={() => board.setSidebarCollapsed(!board.sidebarCollapsed)}
          title={board.sidebarCollapsed ? 'باز کردن نوار ابزار' : 'بستن نوار ابزار'}
          aria-label="تغییر وضعیت نوار ابزار"
        >
          <IconSidebarToggle />
        </button>

        <span className="wb-brand-chip">{BRAND.appTitle}</span>

        <button
          type="button"
          className="icon-btn"
          disabled={!board.canUndo}
          onClick={() => board.undo()}
          title="برگشت به مرحله قبل (Ctrl+Z)"
          aria-label="برگشت"
        >
          <IconUndo />
        </button>
        <button
          type="button"
          className="icon-btn"
          disabled={!board.canRedo}
          onClick={() => board.redo()}
          title="تکرار مرحله بعد (Ctrl+Y)"
          aria-label="تکرار"
        >
          <IconRedo />
        </button>
      </div>

      <div className="wb-topbar-group">
        <button
          type="button"
          className="icon-btn"
          disabled={board.activePageIndex <= 0}
          onClick={() => board.goToPage(board.activePageIndex - 1)}
          title="صفحه قبلی"
          aria-label="صفحه قبلی"
        >
          <IconChevronRight />
        </button>
        <span className="wb-page-pill">
          صفحه {fa(board.activePageIndex + 1)} از {fa(board.pages.length)}
        </span>
        <button
          type="button"
          className="icon-btn"
          disabled={board.activePageIndex >= board.pages.length - 1}
          onClick={() => board.goToPage(board.activePageIndex + 1)}
          title="صفحه بعدی"
          aria-label="صفحه بعدی"
        >
          <IconChevronLeft />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => board.addPage()}
          title="افزودن صفحه جدید"
          aria-label="صفحه جدید"
        >
          <IconPlus />
        </button>
        <button
          type="button"
          className="icon-btn danger-btn"
          disabled={board.pages.length <= 1}
          onClick={() => board.deleteCurrentPage()}
          title="حذف صفحه فعلی"
          aria-label="حذف صفحه"
        >
          <IconTrash />
        </button>
      </div>

      <div className="wb-topbar-group">
        <button
          type="button"
          className="icon-btn"
          onClick={() => board.zoomOut()}
          title="کوچک‌نمایی"
          aria-label="کوچک‌نمایی"
        >
          <IconZoomOut />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => board.resetViewport()}
          title="بازنشانی بزرگ‌نمایی به اندازه صفحه"
        >
          {fa(Math.round(board.viewport.zoom * 100))}٪
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => board.zoomIn()}
          title="بزرگ‌نمایی"
          aria-label="بزرگ‌نمایی"
        >
          <IconZoomIn />
        </button>

        <span
          className={`wb-save-pill ${
            board.saveStatus === 'saving'
              ? 'is-saving'
              : board.saveStatus === 'error'
                ? 'is-error'
                : ''
          }`}
        >
          {saveLabel}
        </span>

        {pwa.isOffline && (
          <span
            className="wb-offline-pill"
            title="اتصال اینترنت قطع است؛ تغییرات روی دستگاه ذخیره می‌شوند"
          >
            <IconWifiOff />
            <span>آفلاین</span>
          </span>
        )}

        {pwa.updateAvailable && (
          <button
            type="button"
            className="wb-update-btn"
            onClick={() => pwa.applyUpdate()}
            title="نسخه جدید آماده است — برای بروزرسانی کلیک کنید"
          >
            بروزرسانی نسخه جدید
          </button>
        )}

        {pwa.showInstallOption && (
          <button
            type="button"
            className="wb-install-btn"
            onClick={onInstallClick}
            title="افزودن به صفحه اصلی"
          >
            <IconInstall />
            <span>نصب برنامه</span>
          </button>
        )}

        <button
          type="button"
          className="icon-btn"
          onClick={() => void board.exportPng()}
          title="دانلود تصویر صفحه (PNG)"
          aria-label="دانلود تصویر"
        >
          <IconDownload />
        </button>
        <button
          type="button"
          className="icon-btn"
          disabled={board.exportingPdf}
          onClick={() => void board.exportPdf()}
          title={board.exportingPdf ? 'در حال ساخت فایل PDF...' : 'خروجی PDF از تمام صفحات'}
          aria-label="خروجی PDF"
        >
          <IconPdf />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => void board.exportJson()}
          title="ذخیره فایل پروژه (JSON)"
          aria-label="ذخیره پروژه"
        >
          <IconSaveJson />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => jsonInputRef.current?.click()}
          title="باز کردن فایل پروژه (JSON)"
          aria-label="باز کردن پروژه"
        >
          <IconFolderOpen />
        </button>
        <input
          ref={jsonInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={handleImportChange}
        />

        <button
          type="button"
          className="icon-btn"
          onClick={() => board.toggleTheme()}
          title={board.theme === 'light' ? 'حالت شب' : 'حالت روز'}
          aria-label="تغییر تم"
        >
          {board.theme === 'light' ? <IconMoon /> : <IconSun />}
        </button>
      </div>
    </header>
  );
}
