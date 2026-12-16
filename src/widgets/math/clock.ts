import type { WidgetDefinition } from '@/types/board';
import { fa } from '@/utils/persian';

export interface ClockData {
  readonly hours: number;
  readonly minutes: number;
  readonly showDigital: boolean;
  readonly showMinuteTicks: boolean;
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

export const clockWidget: WidgetDefinition<ClockData> = {
  type: 'clock',
  title: 'ساعت آموزشی',
  category: 'math',
  accentColor: '#0284c7',
  defaultWidth: 236,
  defaultHeight: 274,

  createDefaultData(): ClockData {
    return {
      hours: 3,
      minutes: 15,
      showDigital: true,
      showMinuteTicks: true,
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as ClockData;
    const hours = ((data.hours % 12) + 12) % 12 || 12;
    const minutes = ((data.minutes % 60) + 60) % 60;
    const digitalHeight = data.showDigital ? 42 : 0;
    const radius = Math.min(w, h - digitalHeight) * 0.44;
    const cy = -digitalHeight * 0.45;
    const accent = obj.color || '#0284c7';

    ctx.save();

    // Outer bezel
    ctx.fillStyle = rc.darkCanvas ? '#1e293b' : '#ffffff';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft inner ring
    ctx.strokeStyle = rc.darkCanvas ? 'rgba(148,163,184,0.22)' : 'rgba(14,165,233,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, cy, radius - 8, 0, Math.PI * 2);
    ctx.stroke();

    // 60 ticks
    for (let i = 0; i < 60; i++) {
      const isHourTick = i % 5 === 0;
      if (!data.showMinuteTicks && !isHourTick) continue;
      const ang = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const rOuter = radius - 6;
      const rInner = isHourTick ? radius - 16 : radius - 11;
      ctx.strokeStyle = isHourTick
        ? rc.darkCanvas
          ? '#e2e8f0'
          : '#334155'
        : rc.darkCanvas
          ? '#64748b'
          : '#94a3b8';
      ctx.lineWidth = isHourTick ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
      ctx.lineTo(Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
      ctx.stroke();
    }

    // Hour numbers 1..12 in Persian
    const numRadius = radius * 0.72;
    ctx.fillStyle = rc.darkCanvas ? '#f1f5f9' : '#1e293b';
    ctx.font = `700 ${Math.max(13, Math.round(radius * 0.17))}px 'F2', Tahoma, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let n = 1; n <= 12; n++) {
      const ang = (n / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(fa(n), Math.cos(ang) * numRadius, cy + Math.sin(ang) * numRadius + 1);
    }

    // Minute hand (long blue)
    const minAngle = (minutes / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(
      Math.cos(minAngle) * (radius * 0.76),
      cy + Math.sin(minAngle) * (radius * 0.76)
    );
    ctx.stroke();

    // Hour hand (short red)
    const hourAngle = (((hours % 12) + minutes / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(
      Math.cos(hourAngle) * (radius * 0.5),
      cy + Math.sin(hourAngle) * (radius * 0.5)
    );
    ctx.stroke();

    // Center cap
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Digital readout pill
    if (data.showDigital) {
      const pillW = Math.min(w - 20, 128);
      const pillH = 30;
      const pillY = cy + radius + 12;
      ctx.fillStyle = rc.darkCanvas ? '#0f172a' : '#eff6ff';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, pillY, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = rc.darkCanvas ? '#e2e8f0' : '#1e3a8a';
      ctx.font = "700 17px 'F2', Tahoma, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `${fa(padTwo(hours))}:${fa(padTwo(minutes))}`,
        0,
        pillY + pillH / 2 + 1
      );
    }

    ctx.restore();
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as ClockData;

    const shiftMinutes = (delta: number) => {
      const totalOrig = (data.hours % 12) * 60 + data.minutes;
      const totalNext = ((totalOrig + delta) % 720 + 720) % 720;
      const nextHours = Math.floor(totalNext / 60) || 12;
      const nextMinutes = totalNext % 60;
      ctx.updateData((d) => ({ ...d, hours: nextHours, minutes: nextMinutes }));
    };

    return [
      { id: 'h-plus', label: '+۱ ساعت', run: () => shiftMinutes(60) },
      { id: 'h-minus', label: '−۱ ساعت', run: () => shiftMinutes(-60) },
      { id: 'm-15', label: '+۱۵ دقیقه', run: () => shiftMinutes(15) },
      { id: 'm-5', label: '+۵ دقیقه', run: () => shiftMinutes(5) },
      { id: 'm-minus-5', label: '−۵ دقیقه', run: () => shiftMinutes(-5) },
      { id: 'm-1', label: '+۱ دقیقه', run: () => shiftMinutes(1) },
      {
        id: 'random',
        label: 'ساعت تصادفی',
        run: () => {
          const h = Math.floor(Math.random() * 12) + 1;
          const m = Math.floor(Math.random() * 12) * 5;
          ctx.updateData((d) => ({ ...d, hours: h, minutes: m }));
        },
      },
      {
        id: 'digital',
        label: data.showDigital ? 'مخفی دیجیتال' : 'نمایش دیجیتال',
        active: data.showDigital,
        run: () => ctx.updateData((d) => ({ ...d, showDigital: !data.showDigital })),
      },
    ];
  },
};
