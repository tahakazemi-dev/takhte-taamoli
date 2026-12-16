import { FINGER_IMAGES } from '@/config/assets.manifest';
import type { WidgetDefinition } from '@/types/board';
import { fa } from '@/utils/persian';

export interface FingersData {
  readonly count: number;
  readonly showBadge: boolean;
}

function getFingerAsset(count: number) {
  const safe = Math.max(1, Math.min(10, Math.round(count || 1)));
  return FINGER_IMAGES.find((f) => f.count === safe) ?? FINGER_IMAGES[0];
}

export const fingersWidget: WidgetDefinition<FingersData> = {
  type: 'fingers',
  title: 'شمارش انگشتی',
  category: 'visual',
  accentColor: '#ea580c',
  defaultWidth: 180,
  defaultHeight: 205,

  createDefaultData(): FingersData {
    return {
      count: 5,
      showBadge: true,
    };
  },

  draw(ctx, obj, w, h, rc) {
    const data = obj.data as unknown as FingersData;
    const asset = getFingerAsset(data.count ?? 5);
    const img = rc.getImage(asset.path);

    ctx.save();
    if (img) {
      const ratio = Math.min((w - 8) / asset.width, (h - 8) / asset.height);
      const dw = asset.width * ratio;
      const dh = asset.height * ratio;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = 'rgba(234, 88, 12, 0.14)';
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 12);
      ctx.fill();
      ctx.stroke();
    }

    if (data.showBadge) {
      const badgeR = 17;
      const bx = w / 2 - badgeR - 6;
      const by = -h / 2 + badgeR + 6;
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = "700 16px 'F2', Tahoma, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fa(asset.count), bx, by + 1);
    }

    ctx.restore();
  },

  getAssetKeys(obj) {
    const data = obj.data as unknown as FingersData;
    return [getFingerAsset(data.count ?? 5).path];
  },

  getActions(obj, ctx) {
    const data = obj.data as unknown as FingersData;
    const count = Math.max(1, Math.min(10, data.count ?? 5));

    return [
      {
        id: 'fg-inc',
        label: 'انگشت +',
        run: () =>
          ctx.updateData((d) => ({ ...d, count: Math.min(10, count + 1) })),
      },
      {
        id: 'fg-dec',
        label: 'انگشت −',
        run: () =>
          ctx.updateData((d) => ({ ...d, count: Math.max(1, count - 1) })),
      },
      {
        id: 'fg-badge',
        label: 'نمایش عدد',
        active: Boolean(data.showBadge),
        run: () =>
          ctx.updateData((d) => ({ ...d, showBadge: !data.showBadge })),
      },
    ];
  },
};
