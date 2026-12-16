import type { WidgetDefinition } from '@/types/board';
import { fa } from '@/utils/persian';

interface JumpArc {
  readonly from: number;
  readonly to: number;
  readonly color: string;
}

export interface NumberLineData {
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly showLabels: boolean;
  readonly markerValue: number | null;
  readonly jumps: readonly JumpArc[];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function formatSignedPersian(diff: number): string {
  if (diff > 0) return `+${fa(diff)}`;
  if (diff < 0) return `−${fa(Math.abs(diff))}`;
  return fa(0);
}

export const numberLineWidget: WidgetDefinition<NumberLineData> = {
  type: 'number-line',
  title: 'محور اعداد',
  category: 'math',
  accentColor: '#2563eb',
  defaultWidth: 520,
  defaultHeight: 140,

  createDefaultData(): NumberLineData {
    return {
      min: 0,
      max: 10,
      step: 1,
      showLabels: true,
      markerValue: 0,
      jumps: [],
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as NumberLineData;
    const min = Number.isFinite(data.min) ? data.min : 0;
    const max = Number.isFinite(data.max) && data.max > min ? data.max : min + 10;
    const step = Number.isFinite(data.step) && data.step > 0 ? data.step : 1;
    const accent = obj.color || '#2563eb';
    const ink = rc.darkCanvas ? '#e2e8f0' : '#1e293b';

    const hw = w / 2;
    const hh = h / 2;
    const padX = 28;
    const axisY = hh * 0.28;
    const leftX = -hw + padX;
    const rightX = hw - padX;
    const spanPx = Math.max(40, rightX - leftX);
    const valToX = (val: number) => leftX + ((val - min) / (max - min)) * spanPx;

    ctx.save();

    // Soft card backdrop
    ctx.fillStyle = rc.darkCanvas ? 'rgba(30, 41, 59, 0.88)' : 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = rc.darkCanvas ? 'rgba(148, 163, 184, 0.35)' : 'rgba(203, 213, 225, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-hw + 2, -hh + 2, w - 4, h - 4, 14);
    ctx.fill();
    ctx.stroke();

    // Jump arcs above the axis
    const jumps = Array.isArray(data.jumps) ? data.jumps : [];
    for (const jump of jumps) {
      const x1 = valToX(clamp(jump.from, min, max));
      const x2 = valToX(clamp(jump.to, min, max));
      const midX = (x1 + x2) / 2;
      const dist = Math.abs(x2 - x1);
      const arcTop = axisY - Math.min(h * 0.58, Math.max(26, dist * 0.38));

      ctx.save();
      ctx.strokeStyle = jump.color || '#16a34a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, axisY - 4);
      ctx.quadraticCurveTo(midX, arcTop, x2, axisY - 4);
      ctx.stroke();

      // Small arrow tip at landing point
      const dir = x2 >= x1 ? 1 : -1;
      ctx.fillStyle = jump.color || '#16a34a';
      ctx.beginPath();
      ctx.moveTo(x2, axisY - 3);
      ctx.lineTo(x2 - dir * 8, axisY - 12);
      ctx.lineTo(x2 + dir * 2, axisY - 12);
      ctx.closePath();
      ctx.fill();

      // Jump delta label
      ctx.font = "700 13px 'F2', Tahoma, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        formatSignedPersian(jump.to - jump.from),
        midX,
        (axisY + arcTop) * 0.52
      );
      ctx.restore();
    }

    // Main axis line + double arrowheads
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(leftX - 14, axisY);
    ctx.lineTo(rightX + 14, axisY);
    ctx.stroke();

    // Left arrowhead
    ctx.beginPath();
    ctx.moveTo(leftX - 18, axisY);
    ctx.lineTo(leftX - 9, axisY - 5);
    ctx.lineTo(leftX - 9, axisY + 5);
    ctx.closePath();
    ctx.fill();

    // Right arrowhead
    ctx.beginPath();
    ctx.moveTo(rightX + 18, axisY);
    ctx.lineTo(rightX + 9, axisY - 5);
    ctx.lineTo(rightX + 9, axisY + 5);
    ctx.closePath();
    ctx.fill();

    // Ticks & labels
    const tickCount = Math.round((max - min) / step);
    const maxTicks = Math.min(40, tickCount);
    const labelEvery = maxTicks > 20 ? 2 : 1;

    ctx.font = "600 14px 'F2', Tahoma, sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let i = 0; i <= maxTicks; i++) {
      const val = min + i * step;
      if (val > max + 1e-6) break;
      const x = valToX(val);
      const isMajor = val === 0 || i % labelEvery === 0;
      const tickH = val === 0 ? 11 : isMajor ? 8 : 5;

      ctx.strokeStyle = val === 0 ? accent : ink;
      ctx.lineWidth = val === 0 ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.moveTo(x, axisY - tickH);
      ctx.lineTo(x, axisY + tickH);
      ctx.stroke();

      if (data.showLabels && (i % labelEvery === 0 || val === max)) {
        ctx.fillStyle = val === 0 ? accent : ink;
        const label = val < 0 ? `−${fa(Math.abs(val))}` : fa(val);
        ctx.fillText(label, x, axisY + 13);
      }
    }

    // Active marker dot
    if (data.markerValue !== null && data.markerValue >= min && data.markerValue <= max) {
      const mx = valToX(data.markerValue);
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, axisY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as NumberLineData;
    const min = data.min ?? 0;
    const max = data.max ?? 10;
    const jumps = Array.isArray(data.jumps) ? data.jumps : [];
    const currentPos =
      data.markerValue ?? (jumps.length > 0 ? jumps[jumps.length - 1].to : clamp(0, min, max));

    const applyRange = (nextMin: number, nextMax: number, nextStep: number) => {
      ctx.updateData((d) => ({
        ...d,
        min: nextMin,
        max: nextMax,
        step: nextStep,
        markerValue: clamp(0, nextMin, nextMax),
        jumps: [],
      }));
    };

    const addJump = (delta: number) => {
      const target = clamp(currentPos + delta, min, max);
      if (target === currentPos) return;
      const color = delta > 0 ? '#16a34a' : '#dc2626';
      ctx.updateData((d) => ({
        ...d,
        markerValue: target,
        jumps: [...((d.jumps as JumpArc[]) ?? []), { from: currentPos, to: target, color }],
      }));
    };

    return [
      {
        id: 'range-0-10',
        label: '۰ تا ۱۰',
        active: min === 0 && max === 10,
        run: () => applyRange(0, 10, 1),
      },
      {
        id: 'range-0-20',
        label: '۰ تا ۲۰',
        active: min === 0 && max === 20,
        run: () => applyRange(0, 20, 1),
      },
      {
        id: 'range-neg-10',
        label: '۱۰− تا ۱۰',
        active: min === -10 && max === 10,
        run: () => applyRange(-10, 10, 1),
      },
      {
        id: 'range-0-100',
        label: '۰ تا ۱۰۰',
        active: min === 0 && max === 100,
        run: () => applyRange(0, 100, 10),
      },
      {
        id: 'jump-p1',
        label: `+${fa(data.step || 1)}`,
        run: () => addJump(data.step || 1),
      },
      {
        id: 'jump-p2',
        label: `+${fa((data.step || 1) * 2)}`,
        run: () => addJump((data.step || 1) * 2),
      },
      {
        id: 'jump-m1',
        label: `−${fa(data.step || 1)}`,
        run: () => addJump(-(data.step || 1)),
      },
      {
        id: 'pop-jump',
        label: 'حذف پرش',
        run: () => {
          if (jumps.length === 0) return;
          const nextJumps = jumps.slice(0, -1);
          const lastFrom = jumps[jumps.length - 1].from;
          ctx.updateData((d) => ({
            ...d,
            jumps: nextJumps,
            markerValue: lastFrom,
          }));
        },
      },
      {
        id: 'toggle-labels',
        label: data.showLabels ? 'مخفی عدد' : 'نمایش عدد',
        active: data.showLabels,
        run: () => ctx.updateData((d) => ({ ...d, showLabels: !data.showLabels })),
      },
    ];
  },
};
