import type { WidgetDefinition } from '@/types/board';
import { fa } from '@/utils/persian';

export type RulerVariant = 'ruler' | 'set-square-45' | 'set-square-60';

export interface RulerData {
  readonly variant: RulerVariant;
  readonly lengthCm: number;
}

export const rulerWidget: WidgetDefinition<RulerData> = {
  type: 'ruler',
  title: 'خط‌کش و گونیا',
  category: 'geometry',
  accentColor: '#d97706',
  defaultWidth: 360,
  defaultHeight: 88,

  createDefaultData(): RulerData {
    return {
      variant: 'ruler',
      lengthCm: 15,
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as RulerData;
    const variant: RulerVariant = data.variant || 'ruler';
    const hw = w / 2;
    const hh = h / 2;
    const ink = rc.darkCanvas ? '#fef3c7' : '#78350f';

    ctx.save();
    ctx.fillStyle = rc.darkCanvas
      ? 'rgba(245, 158, 11, 0.18)'
      : 'rgba(254, 243, 199, 0.72)';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;

    if (variant === 'ruler') {
      ctx.beginPath();
      ctx.roundRect(-hw + 1, -hh + 1, w - 2, h - 2, 8);
      ctx.fill();
      ctx.stroke();

      const totalCm = Math.max(10, Math.min(20, data.lengthCm || 15));
      const padX = 16;
      const pxPerCm = (w - padX * 2) / totalCm;
      const totalMm = totalCm * 10;

      ctx.font = "600 11px 'F2', Tahoma, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = ink;
      ctx.strokeStyle = ink;

      for (let mm = 0; mm <= totalMm; mm++) {
        const x = -hw + padX + (mm / 10) * pxPerCm;
        const isCm = mm % 10 === 0;
        const isHalf = mm % 5 === 0 && !isCm;
        const tickLen = isCm ? 20 : isHalf ? 14 : 9;
        ctx.lineWidth = isCm ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(x, -hh + 2);
        ctx.lineTo(x, -hh + 2 + tickLen);
        ctx.stroke();

        if (isCm) {
          ctx.fillText(fa(mm / 10), x, -hh + 24);
        }
      }

      ctx.font = "600 11px 'F2', Tahoma, sans-serif";
      ctx.textBaseline = 'bottom';
      ctx.fillText('سانتی‌متر', 0, hh - 7);
    } else if (variant === 'set-square-45') {
      // Right-angled isosceles triangle (right angle at bottom-left)
      const pad = 4;
      const left = -hw + pad;
      const right = hw - pad;
      const top = -hh + pad;
      const bottom = hh - pad;

      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.lineTo(right, bottom);
      ctx.lineTo(left, bottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner triangle cutout
      const cut = Math.min(w, h) * 0.24;
      if (w - cut * 2.4 > 30 && h - cut * 2.4 > 30) {
        ctx.save();
        ctx.fillStyle = rc.darkCanvas ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.moveTo(left + cut, top + cut * 1.45);
        ctx.lineTo(right - cut * 1.45, bottom - cut);
        ctx.lineTo(left + cut, bottom - cut);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Cm ticks along bottom leg
      const usableW = right - left - 24;
      const cmCount = Math.floor(usableW / 20);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.font = "600 10px 'F2', Tahoma, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let i = 0; i <= cmCount; i++) {
        const tx = left + 10 + i * 20;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx, bottom);
        ctx.lineTo(tx, bottom - 10);
        ctx.stroke();
        if (i % 2 === 0) {
          ctx.fillText(fa(i), tx, bottom - 12);
        }
      }

      ctx.fillText('۴۵°', left + 26, top + 44);
    } else {
      // 30-60-90 set square
      const pad = 4;
      const left = -hw + pad;
      const right = hw - pad;
      const top = -hh + pad;
      const bottom = hh - pad;

      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.lineTo(right, bottom);
      ctx.lineTo(left, bottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const cutX = w * 0.2;
      const cutY = h * 0.24;
      if (w - cutX * 2 > 36 && h - cutY * 2 > 30) {
        ctx.save();
        ctx.fillStyle = rc.darkCanvas ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.moveTo(left + cutX * 0.9, top + cutY * 1.55);
        ctx.lineTo(right - cutX * 1.6, bottom - cutY * 0.85);
        ctx.lineTo(left + cutX * 0.9, bottom - cutY * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      const usableW = right - left - 24;
      const cmCount = Math.floor(usableW / 20);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.font = "600 10px 'F2', Tahoma, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let i = 0; i <= cmCount; i++) {
        const tx = left + 10 + i * 20;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx, bottom);
        ctx.lineTo(tx, bottom - 10);
        ctx.stroke();
        if (i % 2 === 0) {
          ctx.fillText(fa(i), tx, bottom - 12);
        }
      }

      ctx.fillText('۶۰°', left + 26, top + 44);
    }

    ctx.restore();
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as RulerData;
    const variant: RulerVariant = data.variant || 'ruler';

    const switchVariant = (next: RulerVariant) => {
      const dims =
        next === 'ruler'
          ? { bw: 360, bh: 88 }
          : next === 'set-square-45'
            ? { bw: 240, bh: 240 }
            : { bw: 280, bh: 175 };
      ctx.updateObject((o) => ({
        ...o,
        bw: dims.bw,
        bh: dims.bh,
        data: { ...o.data, variant: next },
      }));
    };

    return [
      {
        id: 'var-ruler',
        label: 'خط‌کش',
        active: variant === 'ruler',
        run: () => switchVariant('ruler'),
      },
      {
        id: 'var-45',
        label: 'گونیا ۴۵°',
        active: variant === 'set-square-45',
        run: () => switchVariant('set-square-45'),
      },
      {
        id: 'var-60',
        label: 'گونیا ۶۰°',
        active: variant === 'set-square-60',
        run: () => switchVariant('set-square-60'),
      },
    ];
  },
};
