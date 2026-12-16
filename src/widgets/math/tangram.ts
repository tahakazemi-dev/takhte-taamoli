import { createId } from '@/engine';
import type { BoardObjectBase, Point, WidgetDefinition } from '@/types/board';
import { fa } from '@/utils/persian';

export interface TangramData {
  readonly pieceIndex: number;
  readonly flipped: boolean;
}

interface TangramPieceSpec {
  readonly name: string;
  readonly color: string;
  /** Vertices normalized inside a 200x200 assembled tangram square (0..200) */
  readonly squareVerts: readonly Point[];
}

/**
 * 7 classic tangram polygons arranged in a canonical 200x200 square.
 */
const CLASSIC_TANGRAM: readonly TangramPieceSpec[] = [
  {
    name: 'مثلث بزرگ ۱',
    color: '#ef4444',
    squareVerts: [
      [0, 0],
      [200, 0],
      [100, 100],
    ],
  },
  {
    name: 'مثلث بزرگ ۲',
    color: '#3b82f6',
    squareVerts: [
      [0, 0],
      [100, 100],
      [0, 200],
    ],
  },
  {
    name: 'مثلث متوسط',
    color: '#10b981',
    squareVerts: [
      [200, 100],
      [200, 200],
      [100, 200],
    ],
  },
  {
    name: 'مثلث کوچک ۱',
    color: '#f59e0b',
    squareVerts: [
      [200, 0],
      [200, 100],
      [150, 50],
    ],
  },
  {
    name: 'مثلث کوچک ۲',
    color: '#8b5cf6',
    squareVerts: [
      [100, 100],
      [150, 150],
      [50, 150],
    ],
  },
  {
    name: 'مربع',
    color: '#ec4899',
    squareVerts: [
      [150, 50],
      [200, 100],
      [150, 150],
      [100, 100],
    ],
  },
  {
    name: 'متوازی‌الاضلاع',
    color: '#06b6d4',
    squareVerts: [
      [0, 200],
      [50, 150],
      [150, 150],
      [100, 200],
    ],
  },
];

function getPieceGeometry(pieceIndex: number): {
  readonly spec: TangramPieceSpec;
  readonly localVerts: readonly Point[];
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
} {
  const safeIdx =
    ((pieceIndex % CLASSIC_TANGRAM.length) + CLASSIC_TANGRAM.length) %
    CLASSIC_TANGRAM.length;
  const spec = CLASSIC_TANGRAM[safeIdx];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of spec.squareVerts) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const width = Math.max(20, maxX - minX);
  const height = Math.max(20, maxY - minY);
  const cx = minX + width / 2;
  const cy = minY + height / 2;
  const localVerts: Point[] = spec.squareVerts.map(([x, y]) => [x - cx, y - cy]);
  return { spec, localVerts, minX, minY, width, height };
}

export function createTangramSetObjects(
  centerX: number,
  centerY: number
): BoardObjectBase[] {
  const squareOriginX = centerX - 100;
  const squareOriginY = centerY - 100;

  return CLASSIC_TANGRAM.map((_, idx) => {
    const geom = getPieceGeometry(idx);
    const data: TangramData = {
      pieceIndex: idx,
      flipped: false,
    };
    return {
      id: createId('tan'),
      type: 'tangram',
      x: squareOriginX + geom.minX,
      y: squareOriginY + geom.minY,
      bw: geom.width,
      bh: geom.height,
      k: 1,
      r: 0,
      color: geom.spec.color,
      above: true,
      data: data as unknown as Record<string, unknown>,
    };
  });
}

export const tangramWidget: WidgetDefinition<TangramData> = {
  type: 'tangram',
  title: 'تکه تانگرام',
  category: 'geometry',
  accentColor: '#f59e0b',
  defaultWidth: 140,
  defaultHeight: 140,

  createDefaultData(): TangramData {
    return {
      pieceIndex: 0,
      flipped: false,
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as TangramData;
    const geom = getPieceGeometry(data.pieceIndex ?? 0);
    const scaleX = w / geom.width;
    const scaleY = h / geom.height;
    const fill = obj.color || geom.spec.color;

    ctx.save();
    if (data.flipped) {
      ctx.scale(-1, 1);
    }

    ctx.beginPath();
    geom.localVerts.forEach(([vx, vy], i) => {
      const px = vx * scaleX;
      const py = vy * scaleY;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();

    ctx.fillStyle = `${fill}dd`;
    ctx.fill();
    ctx.strokeStyle = rc.darkCanvas ? '#f8fafc' : '#1e293b';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.restore();
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as TangramData;
    const idx = data.pieceIndex ?? 0;

    return [
      {
        id: 'rot-p45',
        label: `چرخش +${fa(45)}°`,
        run: () => ctx.updateObject((o) => ({ ...o, r: o.r + Math.PI / 4 })),
      },
      {
        id: 'rot-m45',
        label: `چرخش −${fa(45)}°`,
        run: () => ctx.updateObject((o) => ({ ...o, r: o.r - Math.PI / 4 })),
      },
      {
        id: 'flip',
        label: 'قرینه',
        active: Boolean(data.flipped),
        run: () => ctx.updateData((d) => ({ ...d, flipped: !data.flipped })),
      },
      {
        id: 'next-piece',
        label: 'تغییر قطعه',
        run: () => {
          const nextIdx = (idx + 1) % CLASSIC_TANGRAM.length;
          const nextGeom = getPieceGeometry(nextIdx);
          ctx.updateObject((o) => ({
            ...o,
            bw: nextGeom.width,
            bh: nextGeom.height,
            color: nextGeom.spec.color,
            data: { ...o.data, pieceIndex: nextIdx },
          }));
        },
      },
    ];
  },
};
