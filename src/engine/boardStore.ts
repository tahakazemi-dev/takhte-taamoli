import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StickerAsset } from '@/config/assets.manifest';
import {
  clearWorkspaceInDb,
  clampSidebarWidth,
  clampTextFontSize,
  exportPageAsPng,
  exportProjectJson,
  importProjectJson,
  loadPreferences,
  loadWorkspaceFromDb,
  saveAssetBlob,
  savePreferences,
  saveWorkspaceToDb,
} from '@/storage';
import {
  BOARD_DIMENSIONS,
  type BackgroundSpec,
  type BoardObjectBase,
  type BoardOrientation,
  type BoardPage,
  type FontId,
  type ImageObjectData,
  type SelectionTarget,
  type ShapeKind,
  type StickerObjectData,
  type Stroke,
  type TextObjectData,
  type ToolId,
} from '@/types/board';
import { ensureFontLoaded } from '@/utils/fonts';
import { createTangramSetObjects } from '@/widgets/math/tangram';
import { widgetRegistry } from '@/widgets/registry';
import { HistoryManager, type WorkspaceSnapshot } from './history';
import { createId } from './id';
import { BoardImageCache } from './imageCache';

export interface ViewportState {
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
}

export interface SpotlightState {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export type SaveStatus = 'saved' | 'saving' | 'error';

export function createDefaultPage(orientation: BoardOrientation = 'portrait'): BoardPage {
  const dims = BOARD_DIMENSIONS[orientation];
  return {
    id: createId('page'),
    width: dims.width,
    height: dims.height,
    snap: false,
    darkCanvas: false,
    background: { kind: 'plain' },
    strokes: [],
    objects: [],
  };
}

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth || 320, height: img.naturalHeight || 240 });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: 320, height: 240 });
    };
    img.src = url;
  });
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export function useBoardController() {
  const initialPrefs = useMemo(() => loadPreferences(), []);

  const [pages, setPages] = useState<BoardPage[]>(() => [createDefaultPage('portrait')]);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [activeTool, setActiveToolState] = useState<ToolId>('pen');
  const [activeShape, setActiveShape] = useState<ShapeKind>('rect');
  const [shapeFilled, setShapeFilled] = useState(false);

  const [activeColor, setActiveColorState] = useState(initialPrefs.activeColor);
  const [penWidth, setPenWidthState] = useState(initialPrefs.penWidth);
  const [hlWidth, setHlWidthState] = useState(initialPrefs.hlWidth);
  const [eraserWidth, setEraserWidthState] = useState(initialPrefs.eraserWidth);
  const [activeFont, setActiveFontState] = useState<FontId>(initialPrefs.activeFont);
  const [textFontSize, setTextFontSizeState] = useState(initialPrefs.textFontSize);
  const [theme, setThemeState] = useState<'light' | 'dark'>(initialPrefs.theme);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [sidebarWidth, setSidebarWidthState] = useState(initialPrefs.sidebarWidth);
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(
    initialPrefs.sidebarCollapsed
  );
  const [showWatermark, setShowWatermarkState] = useState(initialPrefs.showWatermark);

  const [selection, setSelection] = useState<SelectionTarget>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<ViewportState>({ zoom: 1, panX: 0, panY: 0 });
  const [spotlight, setSpotlight] = useState<SpotlightState>({ x: 368, y: 552, radius: 135 });

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [hydrated, setHydrated] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const historyRef = useRef(new HistoryManager());
  const imageCacheRef = useRef<BoardImageCache | null>(null);
  if (!imageCacheRef.current) {
    imageCacheRef.current = new BoardImageCache();
  }

  const latestWorkspaceRef = useRef<WorkspaceSnapshot>({ pages, activePageIndex });
  latestWorkspaceRef.current = { pages, activePageIndex };

  const saveTimerRef = useRef<number | null>(null);

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(historyRef.current.canUndo());
    setCanRedo(historyRef.current.canRedo());
  }, []);

  // Apply theme attribute to root document element
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Dispose image blob URLs on unmount
  useEffect(() => {
    const cache = imageCacheRef.current;
    return () => {
      cache?.dispose();
    };
  }, []);

  // Hydrate workspace from IndexedDB on startup
  useEffect(() => {
    let cancelled = false;
    historyRef.current.reset({ pages: [createDefaultPage('portrait')], activePageIndex: 0 });
    syncHistoryFlags();

    void (async () => {
      await ensureFontLoaded(initialPrefs.activeFont).catch(() => undefined);
      const saved = await loadWorkspaceFromDb();
      if (cancelled) return;

      if (saved && saved.pages.length > 0) {
        const clampedIndex = Math.max(
          0,
          Math.min(saved.pages.length - 1, saved.activePageIndex)
        );
        const restoredPages = saved.pages.map((p) => ({ ...p }));
        setPages(restoredPages);
        setActivePageIndex(clampedIndex);
        historyRef.current.reset({
          pages: restoredPages,
          activePageIndex: clampedIndex,
        });
        syncHistoryFlags();

        // Preload any non-default fonts referenced in saved text objects
        const fontIds = new Set<FontId>();
        for (const page of restoredPages) {
          for (const obj of page.objects) {
            if (obj.type === 'text') {
              const fid = (obj.data as unknown as TextObjectData).fontId;
              if (fid) fontIds.add(fid);
            }
          }
        }
        for (const fid of fontIds) {
          void ensureFontLoaded(fid).catch(() => undefined);
        }
      }

      if (!cancelled) {
        setHydrated(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialPrefs.activeFont, syncHistoryFlags]);

  const flushSaveNow = useCallback(async () => {
    if (!hydrated) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const snap = latestWorkspaceRef.current;
    setSaveStatus('saving');
    try {
      await saveWorkspaceToDb({
        version: 1,
        savedAt: Date.now(),
        activePageIndex: snap.activePageIndex,
        pages: snap.pages,
      });
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }
  }, [hydrated]);

  // Debounced auto-save on workspace changes (zero setInterval)
  useEffect(() => {
    if (!hydrated) return;
    setSaveStatus('saving');
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void flushSaveNow();
    }, 600);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [pages, activePageIndex, hydrated, flushSaveNow]);

  // Flush pending save when backgrounded or closing
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flushSaveNow();
      }
    };
    const handlePageHide = () => {
      void flushSaveNow();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [flushSaveNow]);

  const currentPage = pages[activePageIndex] ?? pages[0];

  // Center spotlight when page changes dimensions
  useEffect(() => {
    if (!currentPage) return;
    setSpotlight((prev) => ({
      ...prev,
      x: Math.min(currentPage.width - 40, Math.max(40, prev.x || currentPage.width / 2)),
      y: Math.min(currentPage.height - 40, Math.max(40, prev.y || currentPage.height / 2)),
    }));
  }, [currentPage]);

  const commitWorkspace = useCallback(
    (nextPages: BoardPage[], nextIndex: number, recordHistory = true) => {
      setPages(nextPages);
      setActivePageIndex(nextIndex);
      latestWorkspaceRef.current = { pages: nextPages, activePageIndex: nextIndex };
      if (recordHistory) {
        historyRef.current.push({ pages: nextPages, activePageIndex: nextIndex });
        syncHistoryFlags();
      }
    },
    [syncHistoryFlags]
  );

  const updateCurrentPage = useCallback(
    (updater: (page: BoardPage) => BoardPage, recordHistory = true) => {
      const snap = latestWorkspaceRef.current;
      const idx = snap.activePageIndex;
      const target = snap.pages[idx];
      if (!target) return;
      const updated = updater(target);
      const nextPages = snap.pages.map((p, i) => (i === idx ? updated : p));
      commitWorkspace(nextPages, idx, recordHistory);
    },
    [commitWorkspace]
  );

  const commitHistorySnapshot = useCallback(() => {
    historyRef.current.push(latestWorkspaceRef.current);
    syncHistoryFlags();
  }, [syncHistoryFlags]);

  const undo = useCallback((): boolean => {
    const snap = historyRef.current.undo();
    if (!snap) return false;
    setEditingTextId(null);
    setSelection(null);
    setPages(snap.pages);
    setActivePageIndex(Math.max(0, Math.min(snap.pages.length - 1, snap.activePageIndex)));
    syncHistoryFlags();
    return true;
  }, [syncHistoryFlags]);

  const redo = useCallback((): boolean => {
    const snap = historyRef.current.redo();
    if (!snap) return false;
    setEditingTextId(null);
    setSelection(null);
    setPages(snap.pages);
    setActivePageIndex(Math.max(0, Math.min(snap.pages.length - 1, snap.activePageIndex)));
    syncHistoryFlags();
    return true;
  }, [syncHistoryFlags]);

  const setActiveTool = useCallback((tool: ToolId) => {
    setActiveToolState(tool);
    if (tool !== 'sel' && tool !== 'text') {
      setSelection(null);
      setEditingTextId(null);
    }
  }, []);

  const setActiveColor = useCallback((color: string) => {
    setActiveColorState(color);
    savePreferences({ activeColor: color });
  }, []);

  const setPenWidth = useCallback((w: number) => {
    setPenWidthState(w);
    savePreferences({ penWidth: w });
  }, []);

  const setHlWidth = useCallback((w: number) => {
    setHlWidthState(w);
    savePreferences({ hlWidth: w });
  }, []);

  const setEraserWidth = useCallback((w: number) => {
    setEraserWidthState(w);
    savePreferences({ eraserWidth: w });
  }, []);

  const setActiveFont = useCallback(async (fontId: FontId) => {
    await ensureFontLoaded(fontId);
    setActiveFontState(fontId);
    savePreferences({ activeFont: fontId });
  }, []);

  const setTextFontSize = useCallback(
    (size: number, recordHistory = true) => {
      const clamped = clampTextFontSize(size);
      setTextFontSizeState(clamped);
      savePreferences({ textFontSize: clamped });

      if (selection?.kind === 'object') {
        const snap = latestWorkspaceRef.current;
        const currPage = snap.pages[snap.activePageIndex];
        const target = currPage?.objects.find(
          (o) => o.id === selection.id && o.type === 'text'
        );
        if (target) {
          const nextPages = snap.pages.map((p, i) =>
            i === snap.activePageIndex
              ? {
                  ...p,
                  objects: p.objects.map((o) =>
                    o.id === target.id
                      ? {
                          ...o,
                          bh: Math.max(o.bh, Math.round(clamped * 2.1)),
                          data: { ...o.data, fontSize: clamped },
                        }
                      : o
                  ),
                }
              : p
          );
          setPages(nextPages);
          latestWorkspaceRef.current = { pages: nextPages, activePageIndex: snap.activePageIndex };
          if (recordHistory) {
            historyRef.current.push({
              pages: nextPages,
              activePageIndex: snap.activePageIndex,
            });
            syncHistoryFlags();
          }
        }
      }
    },
    [selection, syncHistoryFlags]
  );

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      savePreferences({ theme: next });
      return next;
    });
  }, []);

  const setSidebarWidth = useCallback((width: number, persist = true) => {
    const clamped = clampSidebarWidth(width);
    setSidebarWidthState(clamped);
    if (persist) {
      savePreferences({ sidebarWidth: clamped });
    }
  }, []);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
    savePreferences({ sidebarCollapsed: collapsed });
  }, []);

  const toggleWatermark = useCallback(() => {
    setShowWatermarkState((prev) => {
      const next = !prev;
      savePreferences({ showWatermark: next });
      return next;
    });
  }, []);

  // Viewport actions
  const zoomIn = useCallback(() => {
    setViewport((v) => ({ ...v, zoom: Math.min(3, Number((v.zoom + 0.15).toFixed(2))) }));
  }, []);

  const zoomOut = useCallback(() => {
    setViewport((v) => ({ ...v, zoom: Math.max(0.4, Number((v.zoom - 0.15).toFixed(2))) }));
  }, []);

  const resetViewport = useCallback(() => {
    setViewport({ zoom: 1, panX: 0, panY: 0 });
  }, []);

  // Strokes & objects mutations
  const commitStroke = useCallback(
    (stroke: Stroke) => {
      updateCurrentPage((page) => ({
        ...page,
        strokes: [...page.strokes, stroke],
      }));
    },
    [updateCurrentPage]
  );

  const replaceStrokes = useCallback(
    (strokes: Stroke[], recordHistory = true) => {
      updateCurrentPage(
        (page) => ({
          ...page,
          strokes,
        }),
        recordHistory
      );
    },
    [updateCurrentPage]
  );

  const updateStroke = useCallback(
    (id: string, updater: (s: Stroke) => Stroke, recordHistory = true) => {
      updateCurrentPage(
        (page) => ({
          ...page,
          strokes: page.strokes.map((s) => (s.id === id ? updater(s) : s)),
        }),
        recordHistory
      );
    },
    [updateCurrentPage]
  );

  const addObject = useCallback(
    (obj: BoardObjectBase, selectAfter = true) => {
      updateCurrentPage((page) => ({
        ...page,
        objects: [...page.objects, obj],
      }));
      if (selectAfter) {
        setSelection({ kind: 'object', id: obj.id });
      }
    },
    [updateCurrentPage]
  );

  const updateObject = useCallback(
    (
      id: string,
      updater: (o: BoardObjectBase) => BoardObjectBase,
      recordHistory = true
    ) => {
      updateCurrentPage(
        (page) => ({
          ...page,
          objects: page.objects.map((o) => (o.id === id ? updater(o) : o)),
        }),
        recordHistory
      );
    },
    [updateCurrentPage]
  );

  const deleteSelection = useCallback(() => {
    if (!selection) return;
    if (selection.kind === 'object') {
      const targetId = selection.id;
      const obj = latestWorkspaceRef.current.pages[
        latestWorkspaceRef.current.activePageIndex
      ]?.objects.find((o) => o.id === targetId);
      if (obj?.lock) return;
      updateCurrentPage((page) => ({
        ...page,
        objects: page.objects.filter((o) => o.id !== targetId),
      }));
    } else if (selection.kind === 'stroke') {
      const targetId = selection.id;
      updateCurrentPage((page) => ({
        ...page,
        strokes: page.strokes.filter((s) => s.id !== targetId),
      }));
    }
    setSelection(null);
    setEditingTextId(null);
  }, [selection, updateCurrentPage]);

  const duplicateSelection = useCallback(() => {
    if (!selection) return;
    const page =
      latestWorkspaceRef.current.pages[latestWorkspaceRef.current.activePageIndex];
    if (!page) return;

    if (selection.kind === 'object') {
      const orig = page.objects.find((o) => o.id === selection.id);
      if (!orig) return;
      const copy: BoardObjectBase = {
        ...orig,
        id: createId(orig.type),
        x: orig.x + 24,
        y: orig.y + 24,
        lock: false,
        data: structuredClone(orig.data),
      };
      addObject(copy, true);
    } else if (selection.kind === 'stroke') {
      const orig = page.strokes.find((s) => s.id === selection.id);
      if (!orig) return;
      const copy: Stroke = {
        ...orig,
        id: createId('str'),
        p: orig.p.map(([x, y]) => [x + 24, y + 24]),
      };
      commitStroke(copy);
      setSelection({ kind: 'stroke', id: copy.id });
    }
  }, [selection, addObject, commitStroke]);

  const toggleLockSelection = useCallback(() => {
    if (selection?.kind !== 'object') return;
    updateObject(selection.id, (o) => ({ ...o, lock: !o.lock }), true);
  }, [selection, updateObject]);

  const setSelectionLayer = useCallback(
    (above: boolean) => {
      if (selection?.kind !== 'object') return;
      updateObject(selection.id, (o) => ({ ...o, above }), true);
    },
    [selection, updateObject]
  );

  // Page settings & multi-page actions
  const setPageBackground = useCallback(
    (background: BackgroundSpec) => {
      updateCurrentPage((page) => ({ ...page, background }), true);
    },
    [updateCurrentPage]
  );

  const toggleDarkCanvas = useCallback(() => {
    updateCurrentPage((page) => ({ ...page, darkCanvas: !page.darkCanvas }), true);
  }, [updateCurrentPage]);

  const toggleSnap = useCallback(() => {
    updateCurrentPage((page) => ({ ...page, snap: !page.snap }), true);
  }, [updateCurrentPage]);

  const toggleOrientation = useCallback(() => {
    updateCurrentPage((page) => {
      const isPortrait = page.height >= page.width;
      const nextOrientation: BoardOrientation = isPortrait ? 'landscape' : 'portrait';
      const dims = BOARD_DIMENSIONS[nextOrientation];
      // Reset preset background if orientation changed since presets match aspect ratio
      const nextBg = page.background.kind === 'preset' ? { kind: 'plain' as const } : page.background;
      return {
        ...page,
        width: dims.width,
        height: dims.height,
        background: nextBg,
      };
    }, true);
    setViewport({ zoom: 1, panX: 0, panY: 0 });
  }, [updateCurrentPage]);

  const clearCurrentPage = useCallback(() => {
    updateCurrentPage(
      (page) => ({
        ...page,
        strokes: [],
        objects: [],
      }),
      true
    );
    setSelection(null);
    setEditingTextId(null);
  }, [updateCurrentPage]);

  const addPage = useCallback(() => {
    const snap = latestWorkspaceRef.current;
    const curr = snap.pages[snap.activePageIndex];
    const orientation: BoardOrientation =
      curr && curr.width > curr.height ? 'landscape' : 'portrait';
    const nextPage = createDefaultPage(orientation);
    const insertAt = snap.activePageIndex + 1;
    const nextPages = [
      ...snap.pages.slice(0, insertAt),
      nextPage,
      ...snap.pages.slice(insertAt),
    ];
    setSelection(null);
    setEditingTextId(null);
    commitWorkspace(nextPages, insertAt, true);
  }, [commitWorkspace]);

  const duplicatePage = useCallback(() => {
    const snap = latestWorkspaceRef.current;
    const curr = snap.pages[snap.activePageIndex];
    if (!curr) return;
    const cloned: BoardPage = {
      ...structuredClone(curr),
      id: createId('page'),
    };
    const insertAt = snap.activePageIndex + 1;
    const nextPages = [
      ...snap.pages.slice(0, insertAt),
      cloned,
      ...snap.pages.slice(insertAt),
    ];
    setSelection(null);
    setEditingTextId(null);
    commitWorkspace(nextPages, insertAt, true);
  }, [commitWorkspace]);

  const deleteCurrentPage = useCallback(() => {
    const snap = latestWorkspaceRef.current;
    if (snap.pages.length <= 1) return;
    const nextPages = snap.pages.filter((_, i) => i !== snap.activePageIndex);
    const nextIndex = Math.max(0, Math.min(nextPages.length - 1, snap.activePageIndex));
    setSelection(null);
    setEditingTextId(null);
    commitWorkspace(nextPages, nextIndex, true);
  }, [commitWorkspace]);

  const goToPage = useCallback((index: number) => {
    const snap = latestWorkspaceRef.current;
    const safe = Math.max(0, Math.min(snap.pages.length - 1, index));
    if (safe === snap.activePageIndex) return;
    setSelection(null);
    setEditingTextId(null);
    setActivePageIndex(safe);
  }, []);

  // Media helpers
  const addSticker = useCallback(
    (sticker: StickerAsset) => {
      const page =
        latestWorkspaceRef.current.pages[latestWorkspaceRef.current.activePageIndex];
      if (!page) return;
      const maxSize = 150;
      const ratio = Math.min(maxSize / sticker.width, maxSize / sticker.height, 1.4);
      const bw = Math.round(sticker.width * ratio);
      const bh = Math.round(sticker.height * ratio);

      const data: StickerObjectData = {
        stickerId: sticker.id,
        path: sticker.path,
      };
      const obj: BoardObjectBase = {
        id: createId('stk'),
        type: 'sticker',
        x: Math.round((page.width - bw) / 2),
        y: Math.round((page.height - bh) / 2),
        bw,
        bh,
        k: 1,
        r: 0,
        above: true,
        data: data as unknown as Record<string, unknown>,
      };
      addObject(obj, true);
      setActiveToolState('sel');
    },
    [addObject]
  );

  const addUploadedImage = useCallback(
    async (file: File, asBackground = false) => {
      const assetId = createId('img');
      await saveAssetBlob(assetId, file);

      if (asBackground) {
        setPageBackground({ kind: 'custom', assetId });
        return;
      }

      const { width, height } = await readImageDimensions(file);
      const page =
        latestWorkspaceRef.current.pages[latestWorkspaceRef.current.activePageIndex];
      if (!page) return;
      const maxDim = Math.min(page.width * 0.65, page.height * 0.55);
      const scale = Math.min(1, maxDim / Math.max(width, height));
      const bw = Math.max(60, Math.round(width * scale));
      const bh = Math.max(60, Math.round(height * scale));

      const data: ImageObjectData = {
        assetId,
        naturalWidth: width,
        naturalHeight: height,
      };
      const obj: BoardObjectBase = {
        id: createId('pic'),
        type: 'image',
        x: Math.round((page.width - bw) / 2),
        y: Math.round((page.height - bh) / 2),
        bw,
        bh,
        k: 1,
        r: 0,
        above: false,
        data: data as unknown as Record<string, unknown>,
      };
      addObject(obj, true);
      setActiveToolState('sel');
    },
    [addObject, setPageBackground]
  );

  const addTextAt = useCallback(
    async (x: number, y: number) => {
      await ensureFontLoaded(activeFont).catch(() => undefined);
      const page =
        latestWorkspaceRef.current.pages[latestWorkspaceRef.current.activePageIndex];
      if (!page) return;
      const bw = 240;
      const bh = Math.max(64, Math.round(textFontSize * 2.6));
      const clampedX = Math.max(16, Math.min(page.width - bw - 16, x - bw / 2));
      const clampedY = Math.max(16, Math.min(page.height - bh - 16, y - bh / 2));

      const data: TextObjectData = {
        text: 'متن جدید',
        fontId: activeFont,
        fontSize: textFontSize,
        align: 'right',
        bold: false,
        bgColor: null,
      };
      const obj: BoardObjectBase = {
        id: createId('txt'),
        type: 'text',
        x: Math.round(clampedX),
        y: Math.round(clampedY),
        bw,
        bh,
        k: 1,
        r: 0,
        color: page.darkCanvas ? '#f8fafc' : activeColor,
        above: true,
        data: data as unknown as Record<string, unknown>,
      };
      addObject(obj, true);
      setEditingTextId(obj.id);
    },
    [activeColor, activeFont, addObject, textFontSize]
  );

  // Widgets & PDF Importer
  const addWidget = useCallback(
    (type: string) => {
      const def = widgetRegistry.get(type);
      const page =
        latestWorkspaceRef.current.pages[latestWorkspaceRef.current.activePageIndex];
      if (!def || !page) return;

      const obj: BoardObjectBase = {
        id: createId(def.type),
        type: def.type,
        x: Math.round((page.width - def.defaultWidth) / 2),
        y: Math.round((page.height - def.defaultHeight) / 2),
        bw: def.defaultWidth,
        bh: def.defaultHeight,
        k: 1,
        r: 0,
        color: def.accentColor,
        above: true,
        data: def.createDefaultData() as Record<string, unknown>,
      };
      addObject(obj, true);
      setActiveToolState('sel');
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setSidebarCollapsedState(true);
        savePreferences({ sidebarCollapsed: true });
      }
    },
    [addObject]
  );

  const addTangramSet = useCallback(() => {
    const page =
      latestWorkspaceRef.current.pages[latestWorkspaceRef.current.activePageIndex];
    if (!page) return;
    const pieces = createTangramSetObjects(page.width / 2, page.height / 2);
    updateCurrentPage(
      (curr) => ({
        ...curr,
        objects: [...curr.objects, ...pieces],
      }),
      true
    );
    if (pieces[0]) {
      setSelection({ kind: 'object', id: pieces[0].id });
    }
    setActiveToolState('sel');
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarCollapsedState(true);
      savePreferences({ sidebarCollapsed: true });
    }
  }, [updateCurrentPage]);

  const importPdfPages = useCallback(
    async (
      entries: ReadonlyArray<{ readonly blob: Blob; readonly width: number; readonly height: number }>,
      mode: 'background' | 'image'
    ) => {
      if (entries.length === 0) return;
      const snap = latestWorkspaceRef.current;
      const idx = snap.activePageIndex;
      const curr = snap.pages[idx];
      if (!curr) return;

      const stored = await Promise.all(
        entries.map(async (item) => {
          const assetId = createId('pdf');
          await saveAssetBlob(assetId, item.blob);
          return { ...item, assetId };
        })
      );

      const makePageObj = (
        pageW: number,
        pageH: number,
        item: { assetId: string; width: number; height: number }
      ): BoardObjectBase => {
        const scale = Math.min(
          (pageW * 0.88) / Math.max(1, item.width),
          (pageH * 0.88) / Math.max(1, item.height)
        );
        const bw = Math.round(item.width * scale);
        const bh = Math.round(item.height * scale);
        const data: ImageObjectData = {
          assetId: item.assetId,
          naturalWidth: item.width,
          naturalHeight: item.height,
        };
        return {
          id: createId('pdfpic'),
          type: 'image',
          x: Math.round((pageW - bw) / 2),
          y: Math.round((pageH - bh) / 2),
          bw,
          bh,
          k: 1,
          r: 0,
          above: false,
          data: data as unknown as Record<string, unknown>,
        };
      };

      const first = stored[0];
      const firstOrientation: BoardOrientation =
        first.width > first.height ? 'landscape' : 'portrait';
      const firstDims = BOARD_DIMENSIONS[firstOrientation];

      const updatedFirst: BoardPage =
        mode === 'background'
          ? {
              ...curr,
              width: firstDims.width,
              height: firstDims.height,
              background: { kind: 'custom', assetId: first.assetId },
            }
          : {
              ...curr,
              objects: [...curr.objects, makePageObj(curr.width, curr.height, first)],
            };

      const extraPages: BoardPage[] = stored.slice(1).map((item) => {
        const ori: BoardOrientation = item.width > item.height ? 'landscape' : 'portrait';
        const dims = BOARD_DIMENSIONS[ori];
        const basePage = createDefaultPage(ori);
        if (mode === 'background') {
          return {
            ...basePage,
            background: { kind: 'custom', assetId: item.assetId },
          };
        }
        return {
          ...basePage,
          objects: [makePageObj(dims.width, dims.height, item)],
        };
      });

      const nextPages = [
        ...snap.pages.slice(0, idx),
        updatedFirst,
        ...extraPages,
        ...snap.pages.slice(idx + 1),
      ];

      setSelection(null);
      setEditingTextId(null);
      commitWorkspace(nextPages, idx, true);
      setActiveToolState(mode === 'background' ? 'pen' : 'sel');
      setViewport({ zoom: 1, panX: 0, panY: 0 });
    },
    [commitWorkspace]
  );

  // Import / Export / Reset
  const exportPng = useCallback(async () => {
    const snap = latestWorkspaceRef.current;
    const page = snap.pages[snap.activePageIndex];
    if (!page || !imageCacheRef.current) return;
    await exportPageAsPng(page, {
      showWatermark,
      pageNumber: snap.activePageIndex + 1,
      loadImage: (key) => imageCacheRef.current!.loadImageAsync(key),
    });
  }, [showWatermark]);

  const exportPdf = useCallback(async () => {
    if (exportingPdf || !imageCacheRef.current) return;
    const snap = latestWorkspaceRef.current;
    if (snap.pages.length === 0) return;
    setExportingPdf(true);
    try {
      const { exportPagesAsPdf } = await import('@/storage/pdfExport');
      await exportPagesAsPdf(snap.pages, {
        showWatermark,
        loadImage: (key) => imageCacheRef.current!.loadImageAsync(key),
      });
    } finally {
      setExportingPdf(false);
    }
  }, [exportingPdf, showWatermark]);

  const exportJson = useCallback(async () => {
    const snap = latestWorkspaceRef.current;
    await exportProjectJson(snap.pages, snap.activePageIndex);
  }, []);

  const importJson = useCallback(
    async (file: File) => {
      const imported = await importProjectJson(file);
      setSelection(null);
      setEditingTextId(null);
      setPages(imported.pages);
      setActivePageIndex(imported.activePageIndex);
      historyRef.current.reset({
        pages: imported.pages,
        activePageIndex: imported.activePageIndex,
      });
      syncHistoryFlags();
      await flushSaveNow();
    },
    [flushSaveNow, syncHistoryFlags]
  );

  const resetProject = useCallback(async () => {
    await clearWorkspaceInDb();
    const fresh = [createDefaultPage('portrait')];
    setSelection(null);
    setEditingTextId(null);
    setPages(fresh);
    setActivePageIndex(0);
    setViewport({ zoom: 1, panX: 0, panY: 0 });
    historyRef.current.reset({ pages: fresh, activePageIndex: 0 });
    syncHistoryFlags();
    setSaveStatus('saved');
  }, [syncHistoryFlags]);

  // Global keyboard shortcuts (Ctrl+Z works across Latin & Persian layouts via e.code)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (e.code === 'KeyZ') {
          e.preventDefault();
          if (e.shiftKey) {
            redo();
          } else {
            undo();
          }
          return;
        }
        if (e.code === 'KeyY') {
          e.preventDefault();
          redo();
          return;
        }
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selection) {
          e.preventDefault();
          deleteSelection();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (editingTextId) {
          setEditingTextId(null);
          return;
        }
        if (selection) {
          setSelection(null);
          return;
        }
        if (activeTool === 'spotlight' || activeTool === 'laser') {
          setActiveTool('sel');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTool, deleteSelection, editingTextId, redo, selection, setActiveTool, undo]);

  return {
    pages,
    activePageIndex,
    currentPage,
    activeTool,
    setActiveTool,
    activeShape,
    setActiveShape,
    shapeFilled,
    setShapeFilled,
    activeColor,
    setActiveColor,
    penWidth,
    setPenWidth,
    hlWidth,
    setHlWidth,
    eraserWidth,
    setEraserWidth,
    activeFont,
    setActiveFont,
    textFontSize,
    setTextFontSize,
    theme,
    toggleTheme,
    sidebarWidth,
    setSidebarWidth,
    sidebarCollapsed,
    setSidebarCollapsed,
    showWatermark,
    toggleWatermark,
    selection,
    setSelection,
    editingTextId,
    setEditingTextId,
    viewport,
    setViewport,
    zoomIn,
    zoomOut,
    resetViewport,
    spotlight,
    setSpotlight,
    saveStatus,
    hydrated,
    canUndo,
    canRedo,
    imageCache: imageCacheRef.current,
    undo,
    redo,
    commitStroke,
    replaceStrokes,
    updateStroke,
    addObject,
    updateObject,
    commitHistorySnapshot,
    deleteSelection,
    duplicateSelection,
    toggleLockSelection,
    setSelectionLayer,
    setPageBackground,
    toggleDarkCanvas,
    toggleSnap,
    toggleOrientation,
    clearCurrentPage,
    addPage,
    duplicatePage,
    deleteCurrentPage,
    goToPage,
    addSticker,
    addUploadedImage,
    addTextAt,
    addWidget,
    addTangramSet,
    importPdfPages,
    exportPng,
    exportPdf,
    exportingPdf,
    exportJson,
    importJson,
    resetProject,
  };
}

export type BoardController = ReturnType<typeof useBoardController>;
