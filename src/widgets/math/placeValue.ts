import type { WidgetDefinition } from '@/types/board';
import { fa } from '@/utils/persian';

export interface PlaceValueData {
  readonly columns: 2 | 3 | 4;
  readonly value: number;
  readonly showBlocks: boolean;
  readonly showDigits: boolean;
}

const COLUMN_META = [
  { label: 'یکان', color: '#16a34a', bg: 'rgba(22, 163, 74, 0.14)' },
  { label: 'دهگان', color: '#2563eb', bg: 'rgba(37, 99, 235, 0.14)' },
  { label: 'صدگان', color: '#ea580c', bg: 'rgba(234, 88, 12, 0.14)' },
  { label: 'هزارگان', color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.14)' },
] as const;

function drawUnitBlocks(
  ctx: CanvasRenderingContext2D,
  digit: number,
  placeIdx: number,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  const count = Math.min(9, Math.max(0, digit));
  if (count === 0) return;

  ctx.save();
  ctx.fillStyle = `${color}cc`;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;

  if (placeIdx === 0) {
    // یکان: small unit cubes
    const cols = 3;
    const size = Math.min(13, (w - 16) / 3.8, (h - 14) / 3.8);
    const gap = 3;
    const startX = x + (w - (cols * size + (cols - 1) * gap)) / 2;
    const startY = y + 8;
    for (let i = 0; i < count; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      ctx.fillRect(startX + c * (size + gap), startY + r * (size + gap), size, size);
      ctx.strokeRect(startX + c * (size + gap), startY + r * (size + gap), size, size);
    }
  } else if (placeIdx === 1) {
    // دهگان: vertical 10-rods
    const rodW = Math.min(9, (w - 18) / Math.max(5, count) - 2);
    const rodH = Math.min(64, h - 16);
    const gap = 3;
    const totalW = count * rodW + (count - 1) * gap;
    const startX = x + (w - totalW) / 2;
    const startY = y + (h - rodH) / 2;
    for (let i = 0; i < count; i++) {
      const rx = startX + i * (rodW + gap);
      ctx.fillRect(rx, startY, rodW, rodH);
      ctx.strokeRect(rx, startY, rodW, rodH);
    }
  } else if (placeIdx === 2) {
    // صدگان: 10x10 flat squares
    const cols = 3;
    const sq = Math.min(20, (w - 18) / 3.4, (h - 16) / 3.4);
    const gap = 3;
    const startX = x + (w - (cols * sq + (cols - 1) * gap)) / 2;
    const startY = y + 8;
    for (let i = 0; i < count; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const sx = startX + c * (sq + gap);
      const sy = startY + r * (sq + gap);
      ctx.fillRect(sx, sy, sq, sq);
      ctx.strokeRect(sx, sy, sq, sq);
    }
  } else {
    // هزارگان: 3D-hinted cubes
    const cols = 3;
    const sq = Math.min(18, (w - 20) / 3.5, (h - 16) / 3.5);
    const gap = 4;
    const startX = x + (w - (cols * sq + (cols - 1) * gap)) / 2;
    const startY = y + 10;
    for (let i = 0; i < count; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const sx = startX + c * (sq + gap);
      const sy = startY + r * (sq + gap);
      ctx.fillRect(sx, sy, sq, sq);
      ctx.strokeRect(sx, sy, sq, sq);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 4, sy - 4);
      ctx.lineTo(sx + sq + 4, sy - 4);
      ctx.lineTo(sx + sq, sy);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export const placeValueWidget: WidgetDefinition<PlaceValueData> = {
  type: 'place-value',
  title: 'جدول ارزش مکانی',
  category: 'math',
  accentColor: '#7c3aed',
  defaultWidth: 380,
  defaultHeight: 214,

  createDefaultData(): PlaceValueData {
    return {
      columns: 3,
      value: 245,
      showBlocks: true,
      showDigits: true,
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as PlaceValueData;
    const cols = data.columns === 2 || data.columns === 4 ? data.columns : 3;
    const maxVal = Math.pow(10, cols) - 1;
    const val = Math.max(0, Math.min(maxVal, Math.floor(data.value || 0)));

    const hw = w / 2;
    const hh = h / 2;
    const colW = w / cols;
    const headerH = 34;
    const digitH = data.showDigits ? 38 : 0;
    const bodyH = Math.max(40, h - headerH - digitH);

    ctx.save();

    // Card frame
    ctx.fillStyle = rc.darkCanvas ? '#1e293b' : '#ffffff';
    ctx.strokeStyle = rc.darkCanvas ? '#475569' : '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-hw + 1, -hh + 1, w - 2, h - 2, 12);
    ctx.fill();
    ctx.stroke();

    // Right-to-left Iranian textbook order: rightmost is یکان (idx = 0)
    for (let placeIdx = 0; placeIdx < cols; placeIdx++) {
      const meta = COLUMN_META[placeIdx];
      const visualColFromLeft = cols - 1 - placeIdx;
      const cx = -hw + visualColFromLeft * colW;
      const digit = Math.floor(val / Math.pow(10, placeIdx)) % 10;

      // Column header tint
      ctx.fillStyle = meta.bg;
      ctx.fillRect(cx + 2, -hh + 2, colW - 4, headerH);

      ctx.fillStyle = meta.color;
      ctx.font = "700 14px 'F2', Tahoma, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.label, cx + colW / 2, -hh + headerH / 2 + 1);

      // Vertical separator
      if (visualColFromLeft > 0) {
        ctx.strokeStyle = rc.darkCanvas ? '#475569' : '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, -hh + 2);
        ctx.lineTo(cx, hh - 2);
        ctx.stroke();
      }

      // Base-10 blocks
      if (data.showBlocks) {
        drawUnitBlocks(ctx, digit, placeIdx, cx, -hh + headerH, colW, bodyH, meta.color);
      }

      // Digit cell at bottom
      if (data.showDigits) {
        const dy = hh - digitH;
        ctx.strokeStyle = rc.darkCanvas ? '#475569' : '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + 2, dy);
        ctx.lineTo(cx + colW - 2, dy);
        ctx.stroke();

        ctx.fillStyle = rc.darkCanvas ? '#f8fafc' : '#0f172a';
        ctx.font = "700 22px 'F2', Tahoma, sans-serif";
        ctx.fillText(fa(digit), cx + colW / 2, dy + digitH / 2 + 1);
      }
    }

    // Header bottom divider
    ctx.strokeStyle = rc.darkCanvas ? '#475569' : '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-hw + 2, -hh + headerH);
    ctx.lineTo(hw - 2, -hh + headerH);
    ctx.stroke();

    ctx.restore();
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as PlaceValueData;
    const cols = data.columns === 2 || data.columns === 4 ? data.columns : 3;
    const maxVal = Math.pow(10, cols) - 1;
    const val = Math.max(0, Math.min(maxVal, Math.floor(data.value || 0)));

    const addDelta = (delta: number) => {
      const next = Math.max(0, Math.min(maxVal, val + delta));
      ctx.updateData((d) => ({ ...d, value: next }));
    };

    const setCols = (nextCols: 2 | 3 | 4) => {
      const nextMax = Math.pow(10, nextCols) - 1;
      ctx.updateData((d) => ({
        ...d,
        columns: nextCols,
        value: Math.min(nextMax, val),
      }));
    };

    const actions = [
      { id: 'c2', label: '۲ ستون', active: cols === 2, run: () => setCols(2) },
      { id: 'c3', label: '۳ ستون', active: cols === 3, run: () => setCols(3) },
      { id: 'c4', label: '۴ ستون', active: cols === 4, run: () => setCols(4) },
      { id: 'p1', label: '+۱', run: () => addDelta(1) },
      { id: 'p10', label: '+۱۰', run: () => addDelta(10) },
      ...(cols >= 3 ? [{ id: 'p100', label: '+۱۰۰', run: () => addDelta(100) }] : []),
      ...(cols >= 4 ? [{ id: 'p1000', label: '+۱۰۰۰', run: () => addDelta(1000) }] : []),
      { id: 'm1', label: '−۱', run: () => addDelta(-1) },
      { id: 'm10', label: '−۱۰', run: () => addDelta(-10) },
      {
        id: 'blocks',
        label: 'مکعب‌ها',
        active: data.showBlocks,
        run: () => ctx.updateData((d) => ({ ...d, showBlocks: !data.showBlocks })),
      },
      {
        id: 'digits',
        label: 'رقم‌ها',
        active: data.showDigits,
        run: () => ctx.updateData((d) => ({ ...d, showDigits: !data.showDigits })),
      },
      {
        id: 'zero',
        label: 'صفر',
        run: () => ctx.updateData((d) => ({ ...d, value: 0 })),
      },
    ];

    return actions;
  },
};
