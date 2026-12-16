import { GRID_SIZE } from '@/engine/geometry';
import { createId } from '@/engine/id';
import type { Point, WidgetDefinition } from '@/types/board';
import { fa, formatDecimal } from '@/utils/persian';

export interface CompassData {
  readonly radiusPx: number;
  readonly sweepDeg: number;
  readonly showRadiusLabel: boolean;
}

export const compassWidget: WidgetDefinition<CompassData> = {
  type: 'compass',
  title: 'پرگار',
  category: 'geometry',
  accentColor: '#db2777',
  defaultWidth: 260,
  defaultHeight: 260,

  createDefaultData(): CompassData {
    return {
      radiusPx: 92,
      sweepDeg: 360,
      showRadiusLabel: true,
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as CompassData;
    const accent = obj.color || '#db2777';
    const scaleFactor = Math.min(w, h) / 260;
    const r = Math.max(24, Math.min(Math.min(w, h) * 0.46, (data.radiusPx || 92) * scaleFactor));
    const sweepRad = (Math.max(30, Math.min(360, data.sweepDeg || 360)) * Math.PI) / 180;

    ctx.save();

    // Preview arc / circle
    ctx.strokeStyle = `${accent}cc`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, sweepRad);
    ctx.stroke();

    // Dashed radius segment
    ctx.save();
    ctx.strokeStyle = rc.darkCanvas ? '#94a3b8' : '#64748b';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();
    ctx.restore();

    if (data.showRadiusLabel) {
      const units = (r / (GRID_SIZE * obj.k || GRID_SIZE)).toFixed(1);
      ctx.fillStyle = rc.darkCanvas ? '#f1f5f9' : '#1e293b';
      ctx.font = "700 12px 'F2', Tahoma, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`شعاع: ${formatDecimal(units)}`, r * 0.5, -5);
    }

    // Compass pivot & two legs (needle at (0,0), pencil tip at (r, 0))
    const apexX = r * 0.5;
    const apexY = -Math.max(58, r * 0.95);

    ctx.strokeStyle = rc.darkCanvas ? '#cbd5e1' : '#334155';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(r, -12);
    ctx.stroke();

    // Metal needle at (0,0)
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 0);
    ctx.stroke();

    // Pencil tip at (r,0)
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r, -12);
    ctx.lineTo(r, 0);
    ctx.stroke();

    // Top pivot handle
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(apexX - 5, apexY - 14, 10, 14, 4);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(apexX, apexY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Center needle point
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as CompassData;
    const r = data.radiusPx || 92;

    const adjustRadius = (delta: number) =>
      ctx.updateData((d) => ({
        ...d,
        radiusPx: Math.max(30, Math.min(122, r + delta)),
      }));

    const stampCircle = () => {
      const worldW = obj.bw * obj.k;
      const worldH = obj.bh * obj.k;
      const cx = obj.x + worldW / 2;
      const cy = obj.y + worldH / 2;
      const worldR = Math.max(
        20,
        Math.min(Math.min(worldW, worldH) * 0.46, r * obj.k)
      );
      const sweepRad = (Math.max(30, Math.min(360, data.sweepDeg || 360)) * Math.PI) / 180;
      const isFull = Math.abs((data.sweepDeg || 360) - 360) < 1;
      const segments = isFull ? 48 : Math.max(16, Math.round((data.sweepDeg / 360) * 48));
      const pts: Point[] = [];
      for (let i = 0; i < (isFull ? segments : segments + 1); i++) {
        const t = i / segments;
        const a = obj.r + t * sweepRad;
        pts.push([
          Math.round((cx + Math.cos(a) * worldR) * 10) / 10,
          Math.round((cy + Math.sin(a) * worldR) * 10) / 10,
        ]);
      }
      ctx.commitStroke({
        id: createId('arc'),
        p: pts,
        c: obj.color || '#db2777',
        w: 3.5,
        a: 1,
        z: isFull,
      });
    };

    return [
      { id: 'r-inc', label: 'شعاع +', run: () => adjustRadius(12) },
      { id: 'r-dec', label: 'شعاع −', run: () => adjustRadius(-12) },
      {
        id: 'arc-90',
        label: `کمان ${fa(90)}°`,
        active: data.sweepDeg === 90,
        run: () => ctx.updateData((d) => ({ ...d, sweepDeg: 90 })),
      },
      {
        id: 'arc-180',
        label: `نیم‌دایره ${fa(180)}°`,
        active: data.sweepDeg === 180,
        run: () => ctx.updateData((d) => ({ ...d, sweepDeg: 180 })),
      },
      {
        id: 'arc-360',
        label: `دایره ${fa(360)}°`,
        active: data.sweepDeg === 360,
        run: () => ctx.updateData((d) => ({ ...d, sweepDeg: 360 })),
      },
      {
        id: 'stamp',
        label: 'ثبت روی تخته',
        run: stampCircle,
      },
    ];
  },
};
