import type { BoardObjectBase, Point, Stroke } from '@/types/board';

export const GRID_SIZE = 24;

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export type HandleKind = 'nw' | 'ne' | 'sw' | 'se' | 'rot';

export function snapValue(val: number, enabled: boolean, step = GRID_SIZE): number {
  if (!enabled) return val;
  return Math.round(val / step) * step;
}

export function snapPoint(pt: Point, enabled: boolean): Point {
  if (!enabled) return pt;
  return [snapValue(pt[0], true), snapValue(pt[1], true)];
}

export function getStrokeBounds(stroke: Stroke): Rect {
  if (stroke.p.length === 0) {
    return { x: 0, y: 0, w: 0, h: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of stroke.p) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const pad = Math.max(6, stroke.w * 0.5);
  return {
    x: minX - pad,
    y: minY - pad,
    w: maxX - minX + pad * 2,
    h: maxY - minY + pad * 2,
  };
}

export function distanceToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(px - x1, py - y1);
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function isPointInPolygon(pt: Point, poly: readonly Point[]): boolean {
  if (poly.length < 3) return false;
  let inside = false;
  const [px, py] = pt;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function hitTestStroke(stroke: Stroke, pt: Point, tolerance = 10): boolean {
  if (stroke.p.length === 0) return false;
  const bounds = getStrokeBounds(stroke);
  if (
    pt[0] < bounds.x - tolerance ||
    pt[0] > bounds.x + bounds.w + tolerance ||
    pt[1] < bounds.y - tolerance ||
    pt[1] > bounds.y + bounds.h + tolerance
  ) {
    return false;
  }

  const threshold = Math.max(tolerance, stroke.w * 0.5 + 6);
  if (stroke.p.length === 1) {
    return Math.hypot(pt[0] - stroke.p[0][0], pt[1] - stroke.p[0][1]) <= threshold;
  }

  for (let i = 1; i < stroke.p.length; i++) {
    const [x1, y1] = stroke.p[i - 1];
    const [x2, y2] = stroke.p[i];
    if (distanceToSegment(pt[0], pt[1], x1, y1, x2, y2) <= threshold) {
      return true;
    }
  }

  if (stroke.z && stroke.p.length >= 3) {
    const [x1, y1] = stroke.p[stroke.p.length - 1];
    const [x2, y2] = stroke.p[0];
    if (distanceToSegment(pt[0], pt[1], x1, y1, x2, y2) <= threshold) {
      return true;
    }
    if (stroke.fl && isPointInPolygon(pt, stroke.p)) {
      return true;
    }
  }

  return false;
}

export function moveStroke(stroke: Stroke, dx: number, dy: number): Stroke {
  return {
    ...stroke,
    p: stroke.p.map(([x, y]) => [x + dx, y + dy]),
  };
}

export function getObjectDisplaySize(obj: BoardObjectBase): { w: number; h: number } {
  return {
    w: obj.bw * obj.k,
    h: obj.bh * obj.k,
  };
}

export function worldToObjectLocal(obj: BoardObjectBase, pt: Point): Point {
  const { w, h } = getObjectDisplaySize(obj);
  const cx = obj.x + w / 2;
  const cy = obj.y + h / 2;
  const dx = pt[0] - cx;
  const dy = pt[1] - cy;
  if (!obj.r) {
    return [dx, dy];
  }
  const cos = Math.cos(-obj.r);
  const sin = Math.sin(-obj.r);
  return [dx * cos - dy * sin, dx * sin + dy * cos];
}

export function hitTestObject(obj: BoardObjectBase, pt: Point): boolean {
  const { w, h } = getObjectDisplaySize(obj);
  const [lx, ly] = worldToObjectLocal(obj, pt);
  const pad = 6;
  return Math.abs(lx) <= w / 2 + pad && Math.abs(ly) <= h / 2 + pad;
}

export function hitTestObjectHandles(
  obj: BoardObjectBase,
  pt: Point,
  hitRadius: number
): HandleKind | null {
  const { w, h } = getObjectDisplaySize(obj);
  const [lx, ly] = worldToObjectLocal(obj, pt);
  const hw = w / 2;
  const hh = h / 2;

  // Rotation knob above top-center
  if (Math.hypot(lx, ly - (-hh - 26)) <= hitRadius + 4) {
    return 'rot';
  }

  const corners: ReadonlyArray<{ kind: HandleKind; x: number; y: number }> = [
    { kind: 'nw', x: -hw, y: -hh },
    { kind: 'ne', x: hw, y: -hh },
    { kind: 'sw', x: -hw, y: hh },
    { kind: 'se', x: hw, y: hh },
  ];

  for (const corner of corners) {
    if (Math.hypot(lx - corner.x, ly - corner.y) <= hitRadius) {
      return corner.kind;
    }
  }

  return null;
}
