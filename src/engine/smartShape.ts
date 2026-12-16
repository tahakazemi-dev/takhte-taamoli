import type { Point } from '@/types/board';
import { distanceToSegment } from './geometry';

function rdpSimplify(points: readonly Point[], epsilon: number): Point[] {
  if (points.length <= 2) return points.map(([x, y]) => [x, y]);

  let maxDist = 0;
  let splitIdx = 0;
  const first = points[0];
  const last = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i++) {
    const d = distanceToSegment(
      points[i][0],
      points[i][1],
      first[0],
      first[1],
      last[0],
      last[1]
    );
    if (d > maxDist) {
      maxDist = d;
      splitIdx = i;
    }
  }

  if (maxDist > epsilon) {
    const left = rdpSimplify(points.slice(0, splitIdx + 1), epsilon);
    const right = rdpSimplify(points.slice(splitIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }

  return [
    [first[0], first[1]],
    [last[0], last[1]],
  ];
}

function snapQuadToRectIfClose(verts: readonly Point[]): Point[] {
  if (verts.length !== 4) return verts.map(([x, y]) => [x, y]);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of verts) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }

  const w = maxX - minX;
  const h = maxY - minY;
  const diag = Math.hypot(w, h);
  if (diag < 20) return verts.map(([x, y]) => [x, y]);

  const corners: Point[] = [
    [minX, minY],
    [maxX, minY],
    [maxX, maxY],
    [minX, maxY],
  ];

  // If every vertex sits near one of the bounding box corners, snap to axis-aligned rectangle
  const threshold = Math.max(14, diag * 0.16);
  const allNearBoxCorner = verts.every((v) =>
    corners.some((c) => Math.hypot(v[0] - c[0], v[1] - c[1]) <= threshold)
  );

  if (allNearBoxCorner) {
    return corners;
  }

  return verts.map(([x, y]) => [x, y]);
}

/**
 * Clean geometric shape recognizer for Smart Pen (`hs`).
 * Converts shaky hand-drawn strokes into crisp lines, circles/ellipses,
 * triangles, or rectangles while preserving natural curves when ambiguous.
 */
export function recognizeSmartStroke(rawPoints: readonly Point[]): {
  points: Point[];
  closed: boolean;
} {
  if (rawPoints.length < 3) {
    return {
      points: rawPoints.map(([x, y]) => [x, y]),
      closed: false,
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let totalLen = 0;

  for (let i = 0; i < rawPoints.length; i++) {
    const [x, y] = rawPoints[i];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (i > 0) {
      totalLen += Math.hypot(x - rawPoints[i - 1][0], y - rawPoints[i - 1][1]);
    }
  }

  const bw = maxX - minX;
  const bh = maxY - minY;
  const diag = Math.hypot(bw, bh);
  if (diag < 14) {
    return { points: rawPoints.map(([x, y]) => [x, y]), closed: false };
  }

  const start = rawPoints[0];
  const end = rawPoints[rawPoints.length - 1];
  const startEndDist = Math.hypot(end[0] - start[0], end[1] - start[1]);

  // 1. Open straight line detection
  if (startEndDist > diag * 0.3 && startEndDist > 28) {
    let maxDev = 0;
    for (const pt of rawPoints) {
      const dev = distanceToSegment(pt[0], pt[1], start[0], start[1], end[0], end[1]);
      if (dev > maxDev) maxDev = dev;
    }
    if (maxDev < Math.max(12, totalLen * 0.08)) {
      return {
        points: [
          [start[0], start[1]],
          [end[0], end[1]],
        ],
        closed: false,
      };
    }
  }

  // 2. Closed shape detection
  const closeThreshold = Math.max(36, diag * 0.35);
  if (startEndDist <= closeThreshold && totalLen > diag * 1.4) {
    // Check ellipse/circle fit using normalized radius variation around bounding box center
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const rx = Math.max(8, bw / 2);
    const ry = Math.max(8, bh / 2);

    const normalizedRadii = rawPoints.map(([x, y]) =>
      Math.hypot((x - cx) / rx, (y - cy) / ry)
    );
    const meanR =
      normalizedRadii.reduce((acc, v) => acc + v, 0) / normalizedRadii.length;
    const variance =
      normalizedRadii.reduce((acc, v) => acc + (v - meanR) ** 2, 0) /
      normalizedRadii.length;
    const cv = Math.sqrt(variance) / (meanR || 1);

    if (cv < 0.19) {
      const segments = 48;
      // Snap near-circular shapes to a clean circle
      const ratio = Math.min(rx, ry) / Math.max(rx, ry);
      const finalRx = ratio > 0.85 ? (rx + ry) / 2 : rx;
      const finalRy = ratio > 0.85 ? (rx + ry) / 2 : ry;
      const ellipsePts: Point[] = [];
      for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        ellipsePts.push([
          Math.round((cx + Math.cos(angle) * finalRx) * 10) / 10,
          Math.round((cy + Math.sin(angle) * finalRy) * 10) / 10,
        ]);
      }
      return { points: ellipsePts, closed: true };
    }

    // Polygon detection (triangle / rectangle) via RDP
    const closedLoop: Point[] = [...rawPoints, rawPoints[0]];
    const simplified = rdpSimplify(closedLoop, Math.max(12, diag * 0.065));
    // Remove duplicate closing point
    const verts =
      simplified.length > 2 &&
      Math.hypot(
        simplified[0][0] - simplified[simplified.length - 1][0],
        simplified[0][1] - simplified[simplified.length - 1][1]
      ) < 16
        ? simplified.slice(0, -1)
        : simplified;

    if (verts.length === 3) {
      return { points: verts, closed: true };
    }
    if (verts.length === 4) {
      return { points: snapQuadToRectIfClose(verts), closed: true };
    }
  }

  // Fallback: gentle simplification preserving smooth curve
  return {
    points: rdpSimplify(rawPoints, 1.8),
    closed: false,
  };
}
