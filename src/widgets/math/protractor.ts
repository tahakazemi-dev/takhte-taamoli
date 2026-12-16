import type { WidgetDefinition } from '@/types/board';
import { fa } from '@/utils/persian';

export interface ProtractorData {
  readonly angle: number;
  readonly showRay: boolean;
  readonly showDegreeLabel: boolean;
}

export const protractorWidget: WidgetDefinition<ProtractorData> = {
  type: 'protractor',
  title: 'نقاله',
  category: 'geometry',
  accentColor: '#0284c7',
  defaultWidth: 320,
  defaultHeight: 185,

  createDefaultData(): ProtractorData {
    return {
      angle: 45,
      showRay: true,
      showDegreeLabel: true,
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as ProtractorData;
    const angle = Math.max(0, Math.min(180, data.angle ?? 45));
    const r = Math.min(w * 0.46, h * 0.84);
    const baseY = h * 0.38;
    const ink = rc.darkCanvas ? '#e0f2fe' : '#0f172a';

    ctx.save();

    // Semi-transparent acrylic semicircle body
    ctx.fillStyle = rc.darkCanvas
      ? 'rgba(56, 189, 248, 0.16)'
      : 'rgba(186, 230, 253, 0.42)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, baseY, r, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cutout arc
    ctx.beginPath();
    ctx.arc(0, baseY, r * 0.45, Math.PI, 0, false);
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Optional angle wedge & ray
    if (data.showRay) {
      const rad = (angle * Math.PI) / 180;
      const rayX = Math.cos(rad) * (r * 0.96);
      const rayY = baseY - Math.sin(rad) * (r * 0.96);

      ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      ctx.lineTo(r * 0.45, baseY);
      ctx.arc(0, baseY, r * 0.45, 0, -rad, true);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      ctx.lineTo(rayX, rayY);
      ctx.stroke();

      if (data.showDegreeLabel) {
        const badgeText = `${fa(angle)}°`;
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.roundRect(-24, baseY - r * 0.34 - 12, 48, 24, 999);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = "700 13px 'F2', Tahoma, sans-serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, 0, baseY - r * 0.34 + 1);
      }
    }

    // Degree tick marks 0..180
    for (let deg = 0; deg <= 180; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isTen = deg % 10 === 0;
      const tickLen = deg % 30 === 0 ? 13 : isTen ? 10 : 6;
      const x1 = Math.cos(rad) * r;
      const y1 = baseY - Math.sin(rad) * r;
      const x2 = Math.cos(rad) * (r - tickLen);
      const y2 = baseY - Math.sin(rad) * (r - tickLen);

      ctx.strokeStyle = ink;
      ctx.lineWidth = isTen ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (deg % 30 === 0) {
        const lx = Math.cos(rad) * (r - 22);
        const ly = baseY - Math.sin(rad) * (r - 22);
        ctx.fillStyle = ink;
        ctx.font = "600 10px 'F2', Tahoma, sans-serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fa(deg), lx, ly);
      }
    }

    // Center crosshair
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, baseY);
    ctx.lineTo(8, baseY);
    ctx.moveTo(0, baseY - 8);
    ctx.lineTo(0, baseY + 4);
    ctx.stroke();

    ctx.restore();
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as ProtractorData;
    const angle = Math.max(0, Math.min(180, data.angle ?? 45));
    const adjust = (delta: number) =>
      ctx.updateData((d) => ({
        ...d,
        angle: Math.max(0, Math.min(180, angle + delta)),
      }));

    return [
      { id: 'ang-p15', label: '+۱۵°', run: () => adjust(15) },
      { id: 'ang-p5', label: '+۵°', run: () => adjust(5) },
      { id: 'ang-m5', label: '−۵°', run: () => adjust(-5) },
      { id: 'ang-m15', label: '−۱۵°', run: () => adjust(-15) },
      {
        id: 'toggle-ray',
        label: 'بازوی زاویه',
        active: data.showRay,
        run: () => ctx.updateData((d) => ({ ...d, showRay: !data.showRay })),
      },
      {
        id: 'toggle-deg',
        label: 'عدد درجه',
        active: data.showDegreeLabel,
        run: () =>
          ctx.updateData((d) => ({ ...d, showDegreeLabel: !data.showDegreeLabel })),
      },
    ];
  },
};
