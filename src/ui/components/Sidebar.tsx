import { useRef, useState, type ChangeEvent, type PointerEvent, type ReactNode } from 'react';
import {
  FONTS,
  LANDSCAPE_BACKGROUNDS,
  PORTRAIT_BACKGROUNDS,
  STICKERS,
  assetUrl,
} from '@/config/assets.manifest';
import { BRAND } from '@/config/brand';
import type { BoardController } from '@/engine';
import type { ShapeKind, ToolId } from '@/types/board';
import {
  IconBackgroundTab,
  IconBucket,
  IconCopy,
  IconDot,
  IconEraser,
  IconGrid,
  IconHighlighter,
  IconImage,
  IconInstall,
  IconLaser,
  IconPen,
  IconRotateOrientation,
  IconSelect,
  IconShapes,
  IconSmartPen,
  IconSpotlight,
  IconStickerTab,
  IconText,
  IconToolsTab,
  IconTrash,
  IconWidgetTab,
} from '@/ui/icons/Icons';
import { fa } from '@/utils/persian';
import type { PwaStatus } from '@/utils/pwa';
import { widgetRegistry } from '@/widgets/registry';

interface SidebarProps {
  readonly board: BoardController;
  readonly pwa: PwaStatus;
  readonly onOpenPdfModal: () => void;
  readonly onInstallClick: () => void;
}

type SidebarTab = 'tools' | 'backgrounds' | 'media' | 'widgets';

const TOOLS: ReadonlyArray<{ id: ToolId; label: string; icon: ReactNode }> = [
  { id: 'sel', label: 'انتخاب', icon: <IconSelect /> },
  { id: 'pen', label: 'قلم', icon: <IconPen /> },
  { id: 'hl', label: 'ماژیک', icon: <IconHighlighter /> },
  { id: 'hs', label: 'قلم هوشمند', icon: <IconSmartPen /> },
  { id: 'er', label: 'پاک‌کن', icon: <IconEraser /> },
  { id: 'bk', label: 'سطل رنگ', icon: <IconBucket /> },
  { id: 'dot', label: 'مهر نقطه', icon: <IconDot /> },
  { id: 'text', label: 'متن', icon: <IconText /> },
  { id: 'shape', label: 'اشکال', icon: <IconShapes /> },
  { id: 'spotlight', label: 'نورافکن', icon: <IconSpotlight /> },
  { id: 'laser', label: 'لیزر', icon: <IconLaser /> },
];

const COLOR_PALETTE = [
  '#1e293b',
  '#1d4ed8',
  '#0284c7',
  '#059669',
  '#16a34a',
  '#ca8a04',
  '#ea580c',
  '#dc2626',
  '#db2777',
  '#7c3aed',
  '#64748b',
  '#ffffff',
];

const SHAPES: ReadonlyArray<{ id: ShapeKind; label: string }> = [
  { id: 'rect', label: 'مستطیل' },
  { id: 'circle', label: 'دایره' },
  { id: 'triangle', label: 'مثلث' },
  { id: 'line', label: 'خط' },
  { id: 'arrow', label: 'فلش' },
];

const WIDGET_GROUPS: ReadonlyArray<{
  readonly category: 'math' | 'geometry' | 'visual';
  readonly heading: string;
}> = [
  { category: 'math', heading: 'ریاضی و اعداد' },
  { category: 'geometry', heading: 'ابزارهای هندسی' },
  { category: 'visual', heading: 'نمایشی و تقارن' },
];

export function Sidebar({ board, pwa, onOpenPdfModal, onInstallClick }: SidebarProps) {
  const [tab, setTab] = useState<SidebarTab>('tools');
  const [resizing, setResizing] = useState(false);

  const bgUploadRef = useRef<HTMLInputElement>(null);
  const imageUploadRef = useRef<HTMLInputElement>(null);
  const dragStateRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const page = board.currentPage;
  const isPortrait = !page || page.height >= page.width;
  const presets = isPortrait ? PORTRAIT_BACKGROUNDS : LANDSCAPE_BACKGROUNDS;

  const handleResizePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = { startX: e.clientX, startWidth: board.sidebarWidth };
    setResizing(true);
  };

  const handleResizePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    // In RTL, the sidebar sits on the right; dragging its left edge leftward (smaller clientX) widens it
    const delta = drag.startX - e.clientX;
    board.setSidebarWidth(drag.startWidth + delta, false);
  };

  const handleResizePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    dragStateRef.current = null;
    setResizing(false);
    board.setSidebarWidth(board.sidebarWidth, true);
  };

  const handleImageFile = (asBackground: boolean) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void board.addUploadedImage(file, asBackground);
  };

  // Contextual size slider metadata
  const sizeConfig = (() => {
    if (board.activeTool === 'hl') {
      return {
        label: 'ضخامت ماژیک',
        min: 8,
        max: 56,
        value: board.hlWidth,
        onChange: board.setHlWidth,
      };
    }
    if (board.activeTool === 'er') {
      return {
        label: 'اندازه پاک‌کن',
        min: 10,
        max: 72,
        value: board.eraserWidth,
        onChange: board.setEraserWidth,
      };
    }
    if (board.activeTool === 'spotlight') {
      return {
        label: 'شعاع نورافکن',
        min: 60,
        max: 280,
        value: board.spotlight.radius,
        onChange: (r: number) => board.setSpotlight((s) => ({ ...s, radius: r })),
      };
    }
    return {
      label: 'ضخامت قلم',
      min: 2,
      max: 28,
      value: board.penWidth,
      onChange: board.setPenWidth,
    };
  })();

  const widgets = widgetRegistry.list();

  return (
    <>
      {!board.sidebarCollapsed && (
        <div
          className="wb-drawer-backdrop"
          onClick={() => board.setSidebarCollapsed(true)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`wb-sidebar ${board.sidebarCollapsed ? 'is-collapsed' : ''} ${
          resizing ? 'is-resizing' : ''
        }`}
        style={{ width: board.sidebarWidth }}
        aria-label="نوار ابزار تخته"
      >
        {/* Left-edge drag handle for smooth desktop resizing */}
        <div
          className="wb-resize-handle"
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          onPointerCancel={handleResizePointerUp}
          title="برای تغییر عرض نوار ابزار بکشید"
          role="separator"
          aria-orientation="vertical"
        />

        <nav className="wb-sidebar-tabs" aria-label="تب‌های ابزار">
          <button
            type="button"
            className={`wb-tab-btn ${tab === 'tools' ? 'is-active' : ''}`}
            onClick={() => setTab('tools')}
          >
            <IconToolsTab />
            <span>ابزار</span>
          </button>
          <button
            type="button"
            className={`wb-tab-btn ${tab === 'backgrounds' ? 'is-active' : ''}`}
            onClick={() => setTab('backgrounds')}
          >
            <IconBackgroundTab />
            <span>کادرها</span>
          </button>
          <button
            type="button"
            className={`wb-tab-btn ${tab === 'media' ? 'is-active' : ''}`}
            onClick={() => setTab('media')}
          >
            <IconStickerTab />
            <span>متن و استیکر</span>
          </button>
          <button
            type="button"
            className={`wb-tab-btn ${tab === 'widgets' ? 'is-active' : ''}`}
            onClick={() => setTab('widgets')}
          >
            <IconWidgetTab />
            <span>ابزارک‌ها</span>
          </button>
        </nav>

        <div className="wb-sidebar-body">
          {tab === 'tools' && (
            <>
              <div>
                <h3 className="wb-section-title">ابزارهای تخته</h3>
                <div className="wb-tool-grid">
                  {TOOLS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`wb-tool-btn ${board.activeTool === t.id ? 'is-active' : ''}`}
                      onClick={() => board.setActiveTool(t.id)}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {board.activeTool === 'shape' && (
                <div>
                  <h3 className="wb-section-title">
                    <span>انتخاب شکل</span>
                    <button
                      type="button"
                      className={`pill-btn ${board.shapeFilled ? 'is-active' : ''}`}
                      style={{ minHeight: 30, padding: '0 10px', fontSize: 12 }}
                      onClick={() => board.setShapeFilled(!board.shapeFilled)}
                    >
                      {board.shapeFilled ? 'توپُر' : 'توخالی'}
                    </button>
                  </h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {SHAPES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`pill-btn ${board.activeShape === s.id ? 'is-active' : ''}`}
                        style={{ minHeight: 36 }}
                        onClick={() => board.setActiveShape(s.id)}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="wb-section-title">
                  <span>پالت رنگ</span>
                  <input
                    type="color"
                    value={board.activeColor}
                    onChange={(e) => board.setActiveColor(e.target.value)}
                    title="انتخاب رنگ دلخواه"
                    style={{
                      width: 28,
                      height: 28,
                      border: 'none',
                      padding: 0,
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  />
                </h3>
                <div className="wb-color-grid">
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`wb-color-swatch ${board.activeColor === c ? 'is-active' : ''}`}
                      style={{ backgroundColor: c }}
                      onClick={() => board.setActiveColor(c)}
                      aria-label={`رنگ ${c}`}
                    />
                  ))}
                </div>
              </div>

              <div className="wb-slider-row">
                <div className="wb-section-title" style={{ marginBottom: 0 }}>
                  <span>{sizeConfig.label}</span>
                  <span>{fa(sizeConfig.value)}</span>
                </div>
                <input
                  type="range"
                  min={sizeConfig.min}
                  max={sizeConfig.max}
                  value={sizeConfig.value}
                  onChange={(e) => sizeConfig.onChange(Number(e.target.value))}
                />
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  style={{ flex: 1 }}
                  onClick={() => board.duplicatePage()}
                  title="ساخت یک کپی از همین صفحه"
                >
                  <IconCopy />
                  <span>کپی صفحه</span>
                </button>
                <button
                  type="button"
                  className="danger-btn"
                  style={{ flex: 1 }}
                  onClick={() => {
                    if (window.confirm('تمام محتوای این صفحه پاک شود؟')) {
                      board.clearCurrentPage();
                    }
                  }}
                >
                  <IconTrash />
                  <span>پاک کردن صفحه</span>
                </button>
              </div>
            </>
          )}

          {tab === 'backgrounds' && (
            <>
              <div>
                <h3 className="wb-section-title">تنظیمات صفحه</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className={page?.background.kind === 'plain' ? 'is-active' : ''}
                    onClick={() => board.setPageBackground({ kind: 'plain' })}
                  >
                    ساده
                  </button>
                  <button
                    type="button"
                    className={page?.background.kind === 'grid' ? 'is-active' : ''}
                    onClick={() => board.setPageBackground({ kind: 'grid' })}
                  >
                    <IconGrid />
                    <span>شطرنجی</span>
                  </button>
                  <button
                    type="button"
                    className={page?.darkCanvas ? 'is-active' : ''}
                    onClick={() => board.toggleDarkCanvas()}
                  >
                    تخته تیره
                  </button>
                  <button
                    type="button"
                    className={page?.snap ? 'is-active' : ''}
                    onClick={() => board.toggleSnap()}
                  >
                    چسبیدن به شبکه
                  </button>
                  <button type="button" onClick={() => board.toggleOrientation()}>
                    <IconRotateOrientation />
                    <span>{isPortrait ? 'حالت افقی' : 'حالت عمودی'}</span>
                  </button>
                  <button type="button" onClick={() => bgUploadRef.current?.click()}>
                    <IconImage />
                    <span>آپلود پس‌زمینه</span>
                  </button>
                  <input
                    ref={bgUploadRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleImageFile(true)}
                  />
                </div>
              </div>

              <div>
                <h3 className="wb-section-title">
                  <span>{isPortrait ? 'کادرهای عمودی' : 'کادرهای افقی'}</span>
                  <span>{fa(presets.length)} کادر</span>
                </h3>
                <div className="wb-thumb-grid">
                  {presets.map((bg) => {
                    const isActive =
                      page?.background.kind === 'preset' &&
                      page.background.path === bg.path;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        className={`wb-thumb-btn ${isActive ? 'is-active' : ''}`}
                        onClick={() =>
                          board.setPageBackground({
                            kind: 'preset',
                            orientation: isPortrait ? 'portrait' : 'landscape',
                            path: bg.path,
                          })
                        }
                        title={bg.id}
                      >
                        <img
                          src={assetUrl(bg.thumbPath)}
                          alt={bg.id}
                          loading="lazy"
                          decoding="async"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'media' && (
            <>
              <div>
                <h3 className="wb-section-title">متن و تصویر</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      const w = page?.width ?? 736;
                      const h = page?.height ?? 1104;
                      void board.addTextAt(w / 2, h / 2);
                      board.setActiveTool('sel');
                    }}
                  >
                    <IconText />
                    <span>افزودن متن</span>
                  </button>
                  <button type="button" onClick={() => imageUploadRef.current?.click()}>
                    <IconImage />
                    <span>آپلود عکس</span>
                  </button>
                  <input
                    ref={imageUploadRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleImageFile(false)}
                  />
                </div>
              </div>

              <div>
                <h3 className="wb-section-title">انتخاب فونت فارسی (WOFF2)</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={board.activeFont === f.id ? 'is-active' : ''}
                      onClick={() => void board.setActiveFont(f.id)}
                      style={{ fontFamily: f.id }}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="wb-slider-row">
                <div className="wb-section-title" style={{ marginBottom: 0 }}>
                  <span>اندازه متن</span>
                  <span>{fa(board.textFontSize)} px</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={96}
                  value={board.textFontSize}
                  onChange={(e) => board.setTextFontSize(Number(e.target.value))}
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {[12, 18, 24, 36, 48].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`pill-btn ${board.textFontSize === sz ? 'is-active' : ''}`}
                      style={{ flex: 1, minHeight: 34, padding: '0 6px', fontSize: 12 }}
                      onClick={() => board.setTextFontSize(sz)}
                    >
                      {fa(sz)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="wb-section-title">
                  <span>استیکرهای آماده</span>
                  <span>{fa(STICKERS.length)} عدد</span>
                </h3>
                <div className="wb-thumb-grid">
                  {STICKERS.map((sticker) => (
                    <button
                      key={sticker.id}
                      type="button"
                      className="wb-thumb-btn"
                      onClick={() => board.addSticker(sticker)}
                      title="افزودن به تخته"
                    >
                      <img
                        src={assetUrl(sticker.thumbPath)}
                        alt={sticker.id}
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'widgets' && (
            <>
              <div>
                <h3 className="wb-section-title">اسناد و کتاب درسی</h3>
                <button
                  type="button"
                  onClick={onOpenPdfModal}
                  style={{
                    width: '100%',
                    background: 'var(--primary-soft)',
                    borderColor: 'var(--primary)',
                    color: 'var(--primary)',
                    fontWeight: 700,
                  }}
                >
                  <IconImage />
                  <span>افزودن فایل PDF (بارگذاری تنبل)</span>
                </button>
              </div>

              {WIDGET_GROUPS.map((group) => {
                const items = widgets.filter((w) => w.category === group.category);
                if (items.length === 0) return null;
                return (
                  <div key={group.category}>
                    <h3 className="wb-section-title">{group.heading}</h3>
                    <div className="wb-widget-grid">
                      {items.map((w) => (
                        <button
                          key={w.type}
                          type="button"
                          className="wb-widget-card"
                          onClick={() => board.addWidget(w.type)}
                        >
                          <span
                            className="wb-widget-dot"
                            style={{ backgroundColor: w.accentColor }}
                          />
                          <span>{w.title}</span>
                        </button>
                      ))}
                      {group.category === 'geometry' && (
                        <button
                          type="button"
                          className="wb-widget-card"
                          onClick={() => board.addTangramSet()}
                        >
                          <span
                            className="wb-widget-dot"
                            style={{ backgroundColor: '#f59e0b' }}
                          />
                          <span>مجموعه ۷ تکه تانگرام</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              <div>
                <h3 className="wb-section-title">اطلاعات و تنظیمات</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    className={board.showWatermark ? 'is-active' : ''}
                    onClick={() => board.toggleWatermark()}
                  >
                    نمایش واترمارک ({BRAND.watermarkText})
                  </button>

                  {pwa.showInstallOption ? (
                    <button
                      type="button"
                      className="wb-install-btn"
                      onClick={onInstallClick}
                    >
                      <IconInstall />
                      <span>افزودن به صفحه اصلی (نصب برنامه)</span>
                    </button>
                  ) : pwa.isStandalone ? (
                    <div className="wb-save-pill" style={{ textAlign: 'center' }}>
                      نصب‌شده روی دستگاه ✓
                    </div>
                  ) : null}

                  <div style={{ display: 'flex', gap: 8 }}>
                    {BRAND.socialLinks.map((link) => (
                      <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          flex: 1,
                          minHeight: 40,
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 13,
                          textDecoration: 'none',
                          color: 'var(--primary)',
                          background: 'var(--primary-soft)',
                          fontWeight: 600,
                        }}
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="danger-btn"
                    onClick={() => {
                      if (
                        window.confirm(
                          'آیا مطمئن هستید؟ تمام صفحات ذخیره‌شده پاک شده و یک تخته جدید باز می‌شود.'
                        )
                      ) {
                        void board.resetProject();
                      }
                    }}
                  >
                    شروع پروژه جدید (پاک کردن حافظه)
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
