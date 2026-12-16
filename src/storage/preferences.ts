import type { FontId } from '@/types/board';

const PREFS_STORAGE_KEY = 'takhte_prefs_v1';
const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 420;

export interface WorkspacePreferences {
  readonly theme: 'light' | 'dark';
  readonly sidebarWidth: number;
  readonly sidebarCollapsed: boolean;
  readonly activeColor: string;
  readonly penWidth: number;
  readonly hlWidth: number;
  readonly eraserWidth: number;
  readonly activeFont: FontId;
  readonly textFontSize: number;
  readonly showWatermark: boolean;
}

export function clampTextFontSize(size: number): number {
  if (!Number.isFinite(size)) return 24;
  return Math.min(96, Math.max(10, Math.round(size)));
}

function defaultCollapsedForViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

export function clampSidebarWidth(width: number): number {
  if (!Number.isFinite(width)) return 288;
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)));
}

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  theme: 'light',
  sidebarWidth: 288,
  sidebarCollapsed: defaultCollapsedForViewport(),
  activeColor: '#1d4ed8',
  penWidth: 5,
  hlWidth: 22,
  eraserWidth: 24,
  activeFont: 'F2',
  textFontSize: 24,
  showWatermark: true,
};

function isValidFontId(value: unknown): value is FontId {
  return value === 'F1' || value === 'F2' || value === 'F3' || value === 'L';
}

export function loadPreferences(): WorkspacePreferences {
  const fallback: WorkspacePreferences = {
    ...DEFAULT_PREFERENCES,
    sidebarCollapsed: defaultCollapsedForViewport(),
  };

  if (typeof window === 'undefined') {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WorkspacePreferences>;

    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      sidebarWidth: clampSidebarWidth(parsed.sidebarWidth ?? fallback.sidebarWidth),
      sidebarCollapsed:
        typeof parsed.sidebarCollapsed === 'boolean'
          ? parsed.sidebarCollapsed
          : fallback.sidebarCollapsed,
      activeColor:
        typeof parsed.activeColor === 'string' && parsed.activeColor.length > 0
          ? parsed.activeColor
          : fallback.activeColor,
      penWidth:
        typeof parsed.penWidth === 'number' && parsed.penWidth >= 1 && parsed.penWidth <= 40
          ? parsed.penWidth
          : fallback.penWidth,
      hlWidth:
        typeof parsed.hlWidth === 'number' && parsed.hlWidth >= 6 && parsed.hlWidth <= 64
          ? parsed.hlWidth
          : fallback.hlWidth,
      eraserWidth:
        typeof parsed.eraserWidth === 'number' &&
        parsed.eraserWidth >= 8 &&
        parsed.eraserWidth <= 80
          ? parsed.eraserWidth
          : fallback.eraserWidth,
      activeFont: isValidFontId(parsed.activeFont) ? parsed.activeFont : fallback.activeFont,
      textFontSize: clampTextFontSize(parsed.textFontSize ?? fallback.textFontSize),
      showWatermark:
        typeof parsed.showWatermark === 'boolean'
          ? parsed.showWatermark
          : fallback.showWatermark,
    };
  } catch {
    return fallback;
  }
}

export function savePreferences(partial: Partial<WorkspacePreferences>): WorkspacePreferences {
  const current = loadPreferences();
  const next: WorkspacePreferences = {
    ...current,
    ...partial,
    sidebarWidth: clampSidebarWidth(partial.sidebarWidth ?? current.sidebarWidth),
    textFontSize: clampTextFontSize(partial.textFontSize ?? current.textFontSize),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / privacy mode failures
    }
  }

  return next;
}
