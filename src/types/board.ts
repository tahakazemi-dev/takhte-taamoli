export type FontId = 'F1' | 'F2' | 'F3' | 'L';

export type ToolId =
  | 'sel'
  | 'pen'
  | 'hl'
  | 'er'
  | 'bk'
  | 'hs'
  | 'dot'
  | 'text'
  | 'shape'
  | 'spotlight'
  | 'laser';

export type ShapeKind = 'rect' | 'circle' | 'triangle' | 'line' | 'arrow';

export type BoardOrientation = 'portrait' | 'landscape';

export const BOARD_DIMENSIONS: Record<
  BoardOrientation,
  { readonly width: number; readonly height: number }
> = {
  portrait: { width: 736, height: 1104 },
  landscape: { width: 1104, height: 736 },
} as const;

export type Point = [number, number];

export interface Stroke {
  readonly id: string;
  p: Point[];
  c: string;
  w: number;
  a?: number;
  z?: boolean;
  fl?: string | null;
  hc?: string | null;
  pdfPageKey?: { docId: string; pageKey: string } | null;
}

export type BackgroundSpec =
  | { kind: 'plain' }
  | { kind: 'grid' }
  | { kind: 'preset'; orientation: BoardOrientation; path: string }
  | { kind: 'custom'; assetId: string };

export interface TextObjectData {
  text: string;
  fontId: FontId;
  fontSize: number;
  align: 'right' | 'center' | 'left';
  bold?: boolean;
  bgColor?: string | null;
}

export interface ShapeObjectData {
  shape: ShapeKind;
  strokeWidth: number;
  fillColor: string | null;
  dashed?: boolean;
}

export interface StickerObjectData {
  stickerId: string;
  path: string;
}

export interface ImageObjectData {
  assetId: string;
  naturalWidth: number;
  naturalHeight: number;
}

export interface BoardObjectBase {
  id: string;
  type: string;
  x: number;
  y: number;
  bw: number;
  bh: number;
  k: number;
  r: number;
  color?: string;
  lock?: boolean;
  above?: boolean;
  data: Record<string, unknown>;
}

export type SelectionTarget =
  | { kind: 'object'; id: string }
  | { kind: 'stroke'; id: string }
  | null;

export interface BoardPage {
  id: string;
  width: number;
  height: number;
  snap: boolean;
  darkCanvas: boolean;
  background: BackgroundSpec;
  strokes: Stroke[];
  objects: BoardObjectBase[];
}

export interface HistoryEntry {
  readonly pageIndex: number;
  readonly snapshotJson: string;
}

export interface WidgetAction {
  readonly id: string;
  readonly label: string;
  readonly iconName?: string;
  readonly group?: string;
  readonly active?: boolean;
  readonly run: () => void;
}

export interface WidgetRenderContext {
  readonly getImage: (key: string) => HTMLImageElement | null;
  readonly darkCanvas: boolean;
}

export interface WidgetActionContext {
  readonly updateData: (
    updater: (prev: Record<string, unknown>) => Record<string, unknown>
  ) => void;
  readonly updateObject: (
    updater: (prev: BoardObjectBase) => BoardObjectBase
  ) => void;
  readonly commitStroke: (stroke: Stroke) => void;
}

export type WidgetCategory = 'math' | 'geometry' | 'visual';

export interface WidgetDefinition<TData = Record<string, unknown>> {
  readonly type: string;
  readonly title: string;
  readonly category: WidgetCategory;
  readonly accentColor: string;
  readonly defaultWidth: number;
  readonly defaultHeight: number;
  createDefaultData(): TData;
  draw(
    ctx: CanvasRenderingContext2D,
    obj: BoardObjectBase,
    w: number,
    h: number,
    rc: WidgetRenderContext
  ): void;
  getActions?(obj: BoardObjectBase, ctx: WidgetActionContext): readonly WidgetAction[];
  getAssetKeys?(obj: BoardObjectBase): readonly string[];
}
