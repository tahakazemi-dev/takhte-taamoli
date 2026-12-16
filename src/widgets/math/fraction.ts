import type { WidgetDefinition } from '@/types/board';
import { fa } from '@/utils/persian';

export type FractionShape = 'circle' | 'bar' | 'grid';

export interface FractionData {
  readonly numerator: number;
  readonly denominator: number;
  readonly shape: FractionShape;
  readonly showLabel: boolean;
}

export const fractionWidget: WidgetDefinition<FractionData> = {
  type: 'fraction',
  title: 'شکل کسر',
  category: 'math',
  accentColor: '#16a34a',
  defaultWidth: 236,
  defaultHeight: 262,

  createDefaultData(): FractionData {
    return {
      numerator: 1,
      denominator: 4,
      shape: 'circle',
      showLabel: true,
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as FractionData;
    const denom = Math.max(2, Math.min(16, data.denominator || 4));
    const num = Math.max(0, Math.min(denom, data.numerator ?? 1));
    const fill = obj.color || '#16a34a';
    const emptyBg = rc.darkCanvas ? '#1e293b' : '#ffffff';
    const border = rc.darkCanvas ? '#94a3b8' : '#334155';
    const labelH = data.showLabel ? 54 : 0;
    const centerY = -labelH * 0.44;
    const availH = h - labelH - 16;

    ctx.save();

    if (data.shape === 'circle') {
      const r = Math.min(w - 20, availH) * 0.46;
      for (let i = 0; i < denom; i++) {
        const startA = -Math.PI / 2 + (i / denom) * Math.PI * 2;
        const endA = -Math.PI / 2 + ((i + 1) / denom) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.arc(0, centerY, r, startA, endA);
        ctx.closePath();
        ctx.fillStyle = i < num ? `${fill}cc` : emptyBg;
        ctx.fill();
        ctx.strokeStyle = border;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else if (data.shape === 'bar') {
      const barW = w - 24;
      const barH = Math.min(72, availH * 0.56);
      const x0 = -barW / 2;
      const y0 = centerY - barH / 2;
      const cellW = barW / denom;

      for (let i = 0; i < denom; i++) {
        ctx.fillStyle = i < num ? `${fill}cc` : emptyBg;
        ctx.strokeStyle = border;
        ctx.lineWidth = 2;
        ctx.fillRect(x0 + i * cellW, y0, cellW, barH);
        ctx.strokeRect(x0 + i * cellW, y0, cellW, barH);
      }
    } else {
      // Grid layout
      const cols = Math.ceil(Math.sqrt(denom));
      const rows = Math.ceil(denom / cols);
      const gridW = w - 28;
      const gridH = Math.min(gridW * (rows / cols), availH - 8);
      const cellW = gridW / cols;
      const cellH = gridH / rows;
      const x0 = -gridW / 2;
      const y0 = centerY - gridH / 2;

      for (let i = 0; i < denom; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = x0 + col * cellW;
        const cy = y0 + row * cellH;
        ctx.fillStyle = i < num ? `${fill}cc` : emptyBg;
        ctx.strokeStyle = border;
        ctx.lineWidth = 2;
        ctx.fillRect(cx, cy, cellW, cellH);
        ctx.strokeRect(cx, cy, cellW, cellH);
      }
    }

    // Vertical fraction notation below
    if (data.showLabel) {
      const labelCenterY = h / 2 - 28;
      ctx.fillStyle = rc.darkCanvas ? '#f8fafc' : '#0f172a';
      ctx.font = "700 20px 'F2', Tahoma, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(fa(num), 0, labelCenterY - 3);

      ctx.strokeStyle = rc.darkCanvas ? '#f8fafc' : '#0f172a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-22, labelCenterY);
      ctx.lineTo(22, labelCenterY);
      ctx.stroke();

      ctx.textBaseline = 'top';
      ctx.fillText(fa(denom), 0, labelCenterY + 4);
    }

    ctx.restore();
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as FractionData;
    const denom = Math.max(2, Math.min(16, data.denominator || 4));
    const num = Math.max(0, Math.min(denom, data.numerator ?? 1));

    return [
      {
        id: 'num-inc',
        label: 'صورت +',
        run: () =>
          ctx.updateData((d) => ({ ...d, numerator: Math.min(denom, num + 1) })),
      },
      {
        id: 'num-dec',
        label: 'صورت −',
        run: () => ctx.updateData((d) => ({ ...d, numerator: Math.max(0, num - 1) })),
      },
      {
        id: 'den-inc',
        label: 'مخرج +',
        run: () => {
          const nextD = Math.min(16, denom + 1);
          ctx.updateData((d) => ({
            ...d,
            denominator: nextD,
            numerator: Math.min(nextD, num),
          }));
        },
      },
      {
        id: 'den-dec',
        label: 'مخرج −',
        run: () => {
          const nextD = Math.max(2, denom - 1);
          ctx.updateData((d) => ({
            ...d,
            denominator: nextD,
            numerator: Math.min(nextD, num),
          }));
        },
      },
      {
        id: 'shape-circle',
        label: 'دایره',
        active: data.shape === 'circle',
        run: () => ctx.updateData((d) => ({ ...d, shape: 'circle' })),
      },
      {
        id: 'shape-bar',
        label: 'نوار',
        active: data.shape === 'bar',
        run: () => ctx.updateData((d) => ({ ...d, shape: 'bar' })),
      },
      {
        id: 'shape-grid',
        label: 'شبکه',
        active: data.shape === 'grid',
        run: () => ctx.updateData((d) => ({ ...d, shape: 'grid' })),
      },
      {
        id: 'toggle-label',
        label: data.showLabel ? 'مخفی عدد' : 'نمایش عدد',
        active: data.showLabel,
        run: () => ctx.updateData((d) => ({ ...d, showLabel: !data.showLabel })),
      },
    ];
  },
};
