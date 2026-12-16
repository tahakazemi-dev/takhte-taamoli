import { BRAND } from '@/config/brand';
import { widgetRegistry } from '@/widgets/registry';
import type {
  BoardObjectBase,
  BoardPage,
  ImageObjectData,
  SelectionTarget,
  ShapeObjectData,
  StickerObjectData,
  Stroke,
  TextObjectData,
} from '@/types/board';
import {
  GRID_SIZE,
  getObjectDisplaySize,
  getStrokeBounds,
} from './geometry';

export interface LaserPoint {
  readonly x: number;
  readonly y: number;
  readonly time: number;
}

export interface RenderOptions {
  readonly getImage: (key: string) => HTMLImageElement | null;
  readonly selection: SelectionTarget;
  readonly editingTextId?: string | null;
  readonly activeStroke?: Stroke | null;
  readonly laserTrail?: readonly LaserPoint[];
  readonly eraserCursor?: { readonly x: number; readonly y: number; readonly radius: number } | null;
  readonly showWatermark: boolean;
  readonly forExport?: boolean;
}

function drawGrid(ctx: CanvasRenderingContext2D, page: BoardPage): void {
  const minor = page.darkCanvas ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.15)';
  const major = page.darkCanvas ? 'rgba(148, 163, 184, 0.28)' : 'rgba(59, 130, 246, 0.24)';

  ctx.save();
  ctx.lineWidth = 1;

  for (let x = GRID_SIZE; x < page.width; x += GRID_SIZE) {
    ctx.strokeStyle = x % (GRID_SIZE * 5) === 0 ? major : minor;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, page.height);
    ctx.stroke();
  }

  for (let y = GRID_SIZE; y < page.height; y += GRID_SIZE) {
    ctx.strokeStyle = y % (GRID_SIZE * 5) === 0 ? major : minor;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(page.width, y + 0.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke): void {
  const pts = stroke.p;
  if (pts.length === 0) return;

  ctx.save();
  ctx.globalAlpha = stroke.a ?? 1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pts.length === 1) {
    ctx.fillStyle = stroke.c;
    ctx.beginPath();
    ctx.arc(pts[0][0], pts[0][1], Math.max(2, stroke.w / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);

  if (pts.length === 2 || stroke.z) {
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    if (stroke.z) {
      ctx.closePath();
    }
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
      const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  }

  if (stroke.z && stroke.fl) {
    ctx.fillStyle = stroke.fl;
    ctx.fill();
  }

  ctx.strokeStyle = stroke.c;
  ctx.lineWidth = stroke.w;
  ctx.stroke();
  ctx.restore();
}

function wrapRtlLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para.length === 0) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) {
      lines.push(current);
    }
  }

  return lines.length > 0 ? lines : [''];
}

function drawShapeObject(
  ctx: CanvasRenderingContext2D,
  obj: BoardObjectBase,
  w: number,
  h: number
): void {
  const data = obj.data as unknown as ShapeObjectData;
  const strokeColor = obj.color || '#1d4ed8';
  const strokeWidth = Math.max(1.5, data.strokeWidth || 4);
  const hw = w / 2;
  const hh = h / 2;

  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = strokeWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (data.dashed) {
    ctx.setLineDash([10, 6]);
  }

  switch (data.shape) {
    case 'circle': {
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(4, hw - strokeWidth / 2), Math.max(4, hh - strokeWidth / 2), 0, 0, Math.PI * 2);
      if (data.fillColor) {
        ctx.fillStyle = data.fillColor;
        ctx.fill();
      }
      ctx.stroke();
      break;
    }
    case 'triangle': {
      const pad = strokeWidth / 2;
      ctx.beginPath();
      ctx.moveTo(0, -hh + pad);
      ctx.lineTo(hw - pad, hh - pad);
      ctx.lineTo(-hw + pad, hh - pad);
      ctx.closePath();
      if (data.fillColor) {
        ctx.fillStyle = data.fillColor;
        ctx.fill();
      }
      ctx.stroke();
      break;
    }
    case 'line': {
      ctx.beginPath();
      ctx.moveTo(-hw + strokeWidth, 0);
      ctx.lineTo(hw - strokeWidth, 0);
      ctx.stroke();
      break;
    }
    case 'arrow': {
      const headLen = Math.min(26, Math.max(14, w * 0.2));
      const headHalf = headLen * 0.48;
      const startX = -hw + strokeWidth;
      const tipX = hw - strokeWidth;
      const lineEndX = Math.max(startX, tipX - headLen * 0.72);

      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.lineTo(lineEndX, 0);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = strokeColor;
      ctx.beginPath();
      ctx.moveTo(tipX, 0);
      ctx.lineTo(tipX - headLen, -headHalf);
      ctx.lineTo(tipX - headLen, headHalf);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'rect':
    default: {
      const pad = strokeWidth / 2;
      const rw = Math.max(4, w - strokeWidth);
      const rh = Math.max(4, h - strokeWidth);
      const rad = Math.min(10, rw / 5, rh / 5);
      ctx.beginPath();
      ctx.roundRect(-hw + pad, -hh + pad, rw, rh, rad);
      if (data.fillColor) {
        ctx.fillStyle = data.fillColor;
        ctx.fill();
      }
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function drawTextObject(
  ctx: CanvasRenderingContext2D,
  obj: BoardObjectBase,
  w: number,
  h: number
): void {
  const data = obj.data as unknown as TextObjectData;
  const hw = w / 2;
  const hh = h / 2;
  const padX = 12;
  const padY = 10;
  const fontSize = Math.max(12, data.fontSize || 24);
  const lineHeight = fontSize * 1.48;

  ctx.save();
  if (data.bgColor) {
    ctx.fillStyle = data.bgColor;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, w, h, 10);
    ctx.fill();
  }

  ctx.font = `${data.bold ? '700 ' : ''}${fontSize}px '${data.fontId || 'F2'}', Tahoma, sans-serif`;
  ctx.fillStyle = obj.color || '#1e293b';
  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';

  const maxLineWidth = Math.max(24, w - padX * 2);
  const lines = wrapRtlLines(ctx, data.text || '', maxLineWidth);

  let textX = hw - padX;
  if (data.align === 'center') {
    ctx.textAlign = 'center';
    textX = 0;
  } else if (data.align === 'left') {
    ctx.textAlign = 'left';
    textX = -hw + padX;
  } else {
    ctx.textAlign = 'right';
    textX = hw - padX;
  }

  let y = -hh + padY;
  for (const line of lines) {
    ctx.fillText(line, textX, y);
    y += lineHeight;
  }

  ctx.restore();
}

function drawImagePlaceholder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBoardObject(
  ctx: CanvasRenderingContext2D,
  obj: BoardObjectBase,
  options: RenderOptions,
  darkCanvas: boolean
): void {
  if (obj.type === 'text' && obj.id === options.editingTextId) {
    return;
  }

  const { w, h } = getObjectDisplaySize(obj);
  const cx = obj.x + w / 2;
  const cy = obj.y + h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  if (obj.r) {
    ctx.rotate(obj.r);
  }

  if (obj.type === 'shape') {
    drawShapeObject(ctx, obj, w, h);
  } else if (obj.type === 'text') {
    drawTextObject(ctx, obj, w, h);
  } else if (obj.type === 'sticker') {
    const data = obj.data as unknown as StickerObjectData;
    const img = options.getImage(data.path);
    if (img) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      drawImagePlaceholder(ctx, w, h);
    }
  } else if (obj.type === 'image') {
    const data = obj.data as unknown as ImageObjectData;
    const img = options.getImage(`asset:${data.assetId}`);
    if (img) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      drawImagePlaceholder(ctx, w, h);
    }
  } else {
    const widgetDef = widgetRegistry.get(obj.type);
    if (widgetDef) {
      widgetDef.draw(ctx, obj, w, h, {
        getImage: options.getImage,
        darkCanvas,
      });
    }
  }

  ctx.restore();
}

function drawObjectSelection(
  ctx: CanvasRenderingContext2D,
  obj: BoardObjectBase
): void {
  const { w, h } = getObjectDisplaySize(obj);
  const cx = obj.x + w / 2;
  const cy = obj.y + h / 2;
  const hw = w / 2;
  const hh = h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  if (obj.r) {
    ctx.rotate(obj.r);
  }

  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.75;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(-hw, -hh, w, h);
  ctx.setLineDash([]);

  if (!obj.lock) {
    // Rotation stem & knob
    ctx.beginPath();
    ctx.moveTo(0, -hh);
    ctx.lineTo(0, -hh - 26);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -hh - 26, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Corner handles
    const corners: ReadonlyArray<[number, number]> = [
      [-hw, -hh],
      [hw, -hh],
      [-hw, hh],
      [hw, hh],
    ];
    for (const [hx, hy] of corners) {
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawWatermark(ctx: CanvasRenderingContext2D, page: BoardPage): void {
  if (!BRAND.watermarkText) return;
  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.fillStyle = page.darkCanvas ? '#cbd5e1' : '#334155';
  ctx.font = "14px 'F2', Tahoma, sans-serif";
  ctx.direction = 'rtl';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(BRAND.watermarkText, 16, page.height - 12);
  ctx.restore();
}

function drawLaserTrail(
  ctx: CanvasRenderingContext2D,
  trail: readonly LaserPoint[]
): void {
  if (trail.length < 2) return;
  const now = performance.now();
  const maxAge = 700;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 1; i < trail.length; i++) {
    const p0 = trail[i - 1];
    const p1 = trail[i];
    const age = now - p1.time;
    const life = Math.max(0, 1 - age / maxAge);
    if (life <= 0) continue;

    ctx.strokeStyle = `rgba(239, 68, 68, ${life * 0.9})`;
    ctx.lineWidth = 3 + life * 6;
    ctx.shadowColor = 'rgba(239, 68, 68, 0.75)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }

  const head = trail[trail.length - 1];
  const headLife = Math.max(0, 1 - (now - head.time) / maxAge);
  if (headLife > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${headLife})`;
    ctx.shadowColor = 'rgba(239, 68, 68, 1)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderBoardPage(
  ctx: CanvasRenderingContext2D,
  page: BoardPage,
  options: RenderOptions
): void {
  ctx.save();
  ctx.clearRect(0, 0, page.width, page.height);

  // 1. Base surface
  ctx.fillStyle = page.darkCanvas ? '#182030' : '#ffffff';
  ctx.fillRect(0, 0, page.width, page.height);

  // 2. Background preset / uploaded background
  if (page.background.kind === 'preset') {
    const img = options.getImage(page.background.path);
    if (img) {
      ctx.drawImage(img, 0, 0, page.width, page.height);
    }
  } else if (page.background.kind === 'custom') {
    const img = options.getImage(`asset:${page.background.assetId}`);
    if (img) {
      ctx.drawImage(img, 0, 0, page.width, page.height);
    }
  }

  // 3. Optional grid
  if (page.background.kind === 'grid') {
    drawGrid(ctx, page);
  }

  // 4. Objects behind strokes
  for (const obj of page.objects) {
    if (!obj.above) {
      drawBoardObject(ctx, obj, options, page.darkCanvas);
    }
  }

  // 5. Strokes + live active stroke
  for (const stroke of page.strokes) {
    drawStroke(ctx, stroke);
  }
  if (options.activeStroke) {
    drawStroke(ctx, options.activeStroke);
  }

  // 6. Objects above strokes
  for (const obj of page.objects) {
    if (obj.above) {
      drawBoardObject(ctx, obj, options, page.darkCanvas);
    }
  }

  // 7. Teacher watermark
  if (options.showWatermark) {
    drawWatermark(ctx, page);
  }

  // 8. Interactive overlays (excluded from PNG exports)
  if (!options.forExport) {
    if (options.selection?.kind === 'object') {
      const selectedObj = page.objects.find((o) => o.id === options.selection?.id);
      if (selectedObj && selectedObj.id !== options.editingTextId) {
        drawObjectSelection(ctx, selectedObj);
      }
    } else if (options.selection?.kind === 'stroke') {
      const selectedStroke = page.strokes.find((s) => s.id === options.selection?.id);
      if (selectedStroke) {
        const b = getStrokeBounds(selectedStroke);
        ctx.save();
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 1.75;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.restore();
      }
    }

    if (options.eraserCursor) {
      ctx.save();
      ctx.strokeStyle = page.darkCanvas ? '#f8fafc' : '#1e293b';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(
        options.eraserCursor.x,
        options.eraserCursor.y,
        options.eraserCursor.radius,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (options.laserTrail && options.laserTrail.length > 1) {
      drawLaserTrail(ctx, options.laserTrail);
    }
  }

  ctx.restore();
}
