import { SYMMETRY_IMAGES } from '@/config/assets.manifest';
import type { WidgetDefinition } from '@/types/board';

export interface SymmetryData {
  readonly imageId: string;
  readonly foldProgress: number;
  readonly showAxis: boolean;
}

function getSymmetryAsset(imageId: string) {
  return SYMMETRY_IMAGES.find((s) => s.id === imageId) ?? SYMMETRY_IMAGES[0];
}

export const symmetryWidget: WidgetDefinition<SymmetryData> = {
  type: 'symmetry',
  title: 'تا و تقارن',
  category: 'visual',
  accentColor: '#10b981',
  defaultWidth: 270,
  defaultHeight: 260,

  createDefaultData(): SymmetryData {
    return {
      imageId: SYMMETRY_IMAGES[0]?.id ?? 'sym-01',
      foldProgress: 0,
      showAxis: true,
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as SymmetryData;
    const asset = getSymmetryAsset(data.imageId);
    const img = rc.getImage(asset.path);
    const progress = Math.max(0, Math.min(1, data.foldProgress ?? 0));

    const halfW = w / 2 - 8;
    const maxH = h - 16;
    const scale = Math.min(halfW / asset.width, maxH / asset.height);
    const drawW = asset.width * scale;
    const drawH = asset.height * scale;
    const topY = -drawH / 2;

    ctx.save();

    if (img) {
      // Right original half-shape anchored flush to the symmetry axis (x = 0)
      ctx.drawImage(img, 0, topY, drawW, drawH);

      // Mirrored left half revealed smoothly by foldProgress
      if (progress > 0.02) {
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.75 * progress;
        ctx.scale(-progress, 1);
        ctx.drawImage(img, 0, topY, drawW, drawH);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(0, topY, drawW, drawH, 10);
      ctx.fill();
      ctx.stroke();
    }

    // Dashed vertical axis of symmetry
    if (data.showAxis) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(0, -h / 2 + 4);
      ctx.lineTo(0, h / 2 - 4);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  },

  getAssetKeys(obj) {
    const data = obj.data as unknown as SymmetryData;
    return [getSymmetryAsset(data.imageId).path];
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as SymmetryData;
    const idx = Math.max(
      0,
      SYMMETRY_IMAGES.findIndex((s) => s.id === data.imageId)
    );
    const current = SYMMETRY_IMAGES[idx] ?? SYMMETRY_IMAGES[0];
    const isFull = (data.foldProgress ?? 0) >= 0.99;

    return [
      {
        id: 'sym-toggle',
        label: isFull ? 'پنهان قرینه' : 'نمایش قرینه',
        active: isFull,
        run: () =>
          ctx.updateData((d) => ({ ...d, foldProgress: isFull ? 0 : 1 })),
      },
      {
        id: 'sym-half',
        label: 'نیمه‌تا',
        active: data.foldProgress > 0.4 && data.foldProgress < 0.6,
        run: () => ctx.updateData((d) => ({ ...d, foldProgress: 0.5 })),
      },
      {
        id: 'sym-next',
        label: `شکل بعدی (${current.label})`,
        run: () => {
          const next = SYMMETRY_IMAGES[(idx + 1) % SYMMETRY_IMAGES.length];
          ctx.updateData((d) => ({ ...d, imageId: next.id }));
        },
      },
      {
        id: 'sym-axis',
        label: 'خط تقارن',
        active: Boolean(data.showAxis),
        run: () => ctx.updateData((d) => ({ ...d, showAxis: !data.showAxis })),
      },
    ];
  },
};
