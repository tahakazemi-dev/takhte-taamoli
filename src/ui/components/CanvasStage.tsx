import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from 'react';
import {
  createId,
  getObjectDisplaySize,
  hitTestObject,
  hitTestObjectHandles,
  hitTestStroke,
  moveStroke,
  recognizeSmartStroke,
  renderBoardPage,
  snapPoint,
  type BoardController,
  type HandleKind,
  type LaserPoint,
} from '@/engine';
import type {
  BoardObjectBase,
  Point,
  ShapeObjectData,
  Stroke,
  TextObjectData,
} from '@/types/board';
import { IconCheck } from '@/ui/icons/Icons';
import { fa } from '@/utils/persian';

interface CanvasStageProps {
  readonly board: BoardController;
}

type DragInteraction =
  | {
      readonly kind: 'draw';
      readonly tool: 'pen' | 'hl' | 'hs';
      readonly startedAt: number;
      readonly points: Point[];
    }
  | {
      readonly kind: 'erase';
      readonly erasedAny: boolean;
    }
  | {
      readonly kind: 'move-object';
      readonly id: string;
      readonly startBoard: Point;
      readonly origX: number;
      readonly origY: number;
      readonly moved: boolean;
    }
  | {
      readonly kind: 'scale-object';
      readonly id: string;
      readonly handle: Exclude<HandleKind, 'rot'>;
      readonly cx: number;
      readonly cy: number;
      readonly startDist: number;
      readonly origK: number;
      readonly origBw: number;
      readonly origBh: number;
      readonly moved: boolean;
    }
  | {
      readonly kind: 'rotate-object';
      readonly id: string;
      readonly cx: number;
      readonly cy: number;
      readonly startAngle: number;
      readonly origR: number;
      readonly moved: boolean;
    }
  | {
      readonly kind: 'move-stroke';
      readonly id: string;
      readonly origStroke: Stroke;
      readonly startBoard: Point;
      readonly moved: boolean;
    }
  | {
      readonly kind: 'draw-shape';
      readonly startBoard: Point;
      readonly currentBoard: Point;
    }
  | {
      readonly kind: 'spotlight';
    }
  | {
      readonly kind: 'laser';
    }
  | {
      readonly kind: 'pan';
      readonly startClientX: number;
      readonly startClientY: number;
      readonly origPanX: number;
      readonly origPanY: number;
    };

interface PinchState {
  readonly startDist: number;
  readonly startMidX: number;
  readonly startMidY: number;
  readonly startZoom: number;
  readonly startPanX: number;
  readonly startPanY: number;
}

export function CanvasStage({ board }: CanvasStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [fitScale, setFitScale] = useState(0.6);

  const activePointersRef = useRef(
    new Map<number, { clientX: number; clientY: number }>()
  );
  const pinchRef = useRef<PinchState | null>(null);
  const interactionRef = useRef<DragInteraction | null>(null);

  const activeStrokeRef = useRef<Stroke | null>(null);
  const committedStrokeIdRef = useRef<string | null>(null);
  const draftShapeRef = useRef<BoardObjectBase | null>(null);
  const committedShapeIdRef = useRef<string | null>(null);
  const eraserCursorRef = useRef<{ x: number; y: number; radius: number } | null>(null);
  const laserTrailRef = useRef<LaserPoint[]>([]);

  const renderRafRef = useRef<number | null>(null);
  const laserRafRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ id: string; time: number } | null>(null);

  const page = board.currentPage;

  // Measure container via ResizeObserver (zero polling)
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || !page) return;

    const recomputeFit = () => {
      const pad = window.innerWidth < 768 ? 16 : 32;
      const availW = Math.max(120, stageEl.clientWidth - pad);
      const availH = Math.max(120, stageEl.clientHeight - pad);
      const scale = Math.min(availW / page.width, availH / page.height);
      setFitScale(Number(Math.max(0.15, scale).toFixed(4)));
    };

    recomputeFit();
    const observer = new ResizeObserver(recomputeFit);
    observer.observe(stageEl);
    return () => observer.disconnect();
  }, [page?.width, page?.height]);

  const drawFrame = useCallback(() => {
    renderRafRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas || !page) return;

    const dpr = Math.min(
      2.5,
      Math.max(1, (window.devicePixelRatio || 1) * Math.max(1, board.viewport.zoom))
    );
    const targetW = Math.round(page.width * dpr);
    const targetH = Math.round(page.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const now = performance.now();
    if (laserTrailRef.current.length > 0) {
      laserTrailRef.current = laserTrailRef.current.filter((p) => now - p.time < 700);
    }

    if (
      committedStrokeIdRef.current &&
      page.strokes.some((s) => s.id === committedStrokeIdRef.current)
    ) {
      activeStrokeRef.current = null;
      committedStrokeIdRef.current = null;
    }
    if (
      committedShapeIdRef.current &&
      page.objects.some((o) => o.id === committedShapeIdRef.current)
    ) {
      draftShapeRef.current = null;
      committedShapeIdRef.current = null;
    }

    const pageToRender = draftShapeRef.current
      ? { ...page, objects: [...page.objects, draftShapeRef.current] }
      : page;

    renderBoardPage(ctx, pageToRender, {
      getImage: (key) => board.imageCache.getImageSync(key),
      selection: board.selection,
      editingTextId: board.editingTextId,
      activeStroke: activeStrokeRef.current,
      laserTrail: laserTrailRef.current,
      eraserCursor: board.activeTool === 'er' ? eraserCursorRef.current : null,
      showWatermark: board.showWatermark,
    });
  }, [
    board.activeTool,
    board.editingTextId,
    board.imageCache,
    board.selection,
    board.showWatermark,
    board.viewport.zoom,
    page,
  ]);

  const drawFrameRef = useRef(drawFrame);
  drawFrameRef.current = drawFrame;

  const scheduleRender = useCallback(() => {
    if (renderRafRef.current !== null) return;
    renderRafRef.current = window.requestAnimationFrame(() => {
      renderRafRef.current = null;
      drawFrameRef.current();
    });
  }, []);

  // Trigger render whenever drawFrame inputs (page, selection, tool, etc.) change
  useEffect(() => {
    scheduleRender();
  }, [drawFrame, scheduleRender]);

  // Trigger render when lazy images finish loading
  useEffect(() => {
    return board.imageCache.onLoad(() => {
      scheduleRender();
    });
  }, [board.imageCache, scheduleRender]);

  // Trigger render when any font completes lazy loading
  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    const handler = () => scheduleRender();
    document.fonts.addEventListener('loadingdone', handler);
    return () => document.fonts.removeEventListener('loadingdone', handler);
  }, [scheduleRender]);

  // Cleanup RAF handles on unmount
  useEffect(() => {
    return () => {
      if (renderRafRef.current !== null) window.cancelAnimationFrame(renderRafRef.current);
      if (laserRafRef.current !== null) window.cancelAnimationFrame(laserRafRef.current);
    };
  }, []);

  const ensureLaserLoop = useCallback(() => {
    if (laserRafRef.current !== null) return;
    const tick = () => {
      laserRafRef.current = null;
      const now = performance.now();
      laserTrailRef.current = laserTrailRef.current.filter((p) => now - p.time < 700);
      drawFrameRef.current();
      if (laserTrailRef.current.length > 0) {
        laserRafRef.current = window.requestAnimationFrame(tick);
      }
    };
    laserRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const clientToBoard = useCallback(
    (clientX: number, clientY: number): Point => {
      const canvas = canvasRef.current;
      if (!canvas || !page) return [0, 0];
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return [0, 0];
      const x = ((clientX - rect.left) / rect.width) * page.width;
      const y = ((clientY - rect.top) / rect.height) * page.height;
      return [x, y];
    },
    [page]
  );

  const buildShapeObject = useCallback(
    (start: Point, end: Point): BoardObjectBase => {
      const color = board.activeColor;
      const shape = board.activeShape;
      const strokeWidth = Math.max(2, board.penWidth);

      if (shape === 'line' || shape === 'arrow') {
        const dx = end[0] - start[0];
        const dy = end[1] - start[1];
        const len = Math.max(24, Math.hypot(dx, dy));
        const angle = Math.atan2(dy, dx);
        const bh = Math.max(28, strokeWidth * 5);
        const cx = (start[0] + end[0]) / 2;
        const cy = (start[1] + end[1]) / 2;

        const data: ShapeObjectData = {
          shape,
          strokeWidth,
          fillColor: null,
        };
        return {
          id: createId('shp'),
          type: 'shape',
          x: cx - len / 2,
          y: cy - bh / 2,
          bw: len,
          bh,
          k: 1,
          r: angle,
          color,
          above: true,
          data: data as unknown as Record<string, unknown>,
        };
      }

      const x = Math.min(start[0], end[0]);
      const y = Math.min(start[1], end[1]);
      const bw = Math.max(24, Math.abs(end[0] - start[0]));
      const bh = Math.max(24, Math.abs(end[1] - start[1]));
      const data: ShapeObjectData = {
        shape,
        strokeWidth,
        fillColor: board.shapeFilled ? `${color}33` : null,
      };
      return {
        id: createId('shp'),
        type: 'shape',
        x,
        y,
        bw,
        bh,
        k: 1,
        r: 0,
        color,
        above: true,
        data: data as unknown as Record<string, unknown>,
      };
    },
    [board.activeColor, board.activeShape, board.penWidth, board.shapeFilled]
  );

  const eraseAtPoint = useCallback(
    (pt: Point): boolean => {
      if (!page) return false;
      const radius = board.eraserWidth / 2;
      const remaining = page.strokes.filter((s) => !hitTestStroke(s, pt, radius));
      if (remaining.length !== page.strokes.length) {
        board.replaceStrokes(remaining, false);
        return true;
      }
      return false;
    },
    [board, page]
  );

  const handleBucketFill = useCallback(
    (pt: Point) => {
      if (!page) return;
      const orderedObjs = [
        ...page.objects.filter((o) => o.above).reverse(),
        ...page.objects.filter((o) => !o.above).reverse(),
      ];

      for (const obj of orderedObjs) {
        if (hitTestObject(obj, pt)) {
          if (obj.lock) return;
          if (obj.type === 'shape') {
            board.updateObject(
              obj.id,
              (o) => ({
                ...o,
                data: { ...o.data, fillColor: board.activeColor },
              }),
              true
            );
            return;
          }
          if (obj.type === 'text') {
            board.updateObject(obj.id, (o) => ({ ...o, color: board.activeColor }), true);
            return;
          }
        }
      }

      for (let i = page.strokes.length - 1; i >= 0; i--) {
        const stroke = page.strokes[i];
        if (hitTestStroke(stroke, pt, 12)) {
          board.updateStroke(
            stroke.id,
            (s) => (s.z ? { ...s, fl: board.activeColor } : { ...s, c: board.activeColor }),
            true
          );
          return;
        }
      }
    },
    [board, page]
  );

  const handleStagePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!page) return;

    // Do not intercept clicks inside inline text editor or exit pill
    if (
      e.target instanceof HTMLElement &&
      (e.target.closest('.wb-text-editor-box') ||
        e.target.closest('.wb-spotlight-exit-pill'))
    ) {
      return;
    }

    if (board.editingTextId) {
      board.setEditingTextId(null);
      board.commitHistorySnapshot();
    }

    activePointersRef.current.set(e.pointerId, {
      clientX: e.clientX,
      clientY: e.clientY,
    });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture errors
    }

    // Two-finger pinch zoom & pan
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.max(
        20,
        Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY)
      );
      const midX = (pts[0].clientX + pts[1].clientX) / 2;
      const midY = (pts[0].clientY + pts[1].clientY) / 2;

      // Cancel unintended single-finger stroke started within last 120ms
      if (
        interactionRef.current?.kind === 'draw' &&
        Date.now() - interactionRef.current.startedAt < 120
      ) {
        activeStrokeRef.current = null;
        scheduleRender();
      }
      interactionRef.current = null;
      pinchRef.current = {
        startDist: dist,
        startMidX: midX,
        startMidY: midY,
        startZoom: board.viewport.zoom,
        startPanX: board.viewport.panX,
        startPanY: board.viewport.panY,
      };
      return;
    }

    if (activePointersRef.current.size > 2) {
      return;
    }

    // Middle mouse button or Alt+drag pans the stage
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      interactionRef.current = {
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origPanX: board.viewport.panX,
        origPanY: board.viewport.panY,
      };
      return;
    }

    const pt = clientToBoard(e.clientX, e.clientY);
    const tool = board.activeTool;

    if (tool === 'spotlight') {
      board.setSpotlight((s) => ({ ...s, x: pt[0], y: pt[1] }));
      interactionRef.current = { kind: 'spotlight' };
      return;
    }

    if (tool === 'laser') {
      laserTrailRef.current.push({ x: pt[0], y: pt[1], time: performance.now() });
      ensureLaserLoop();
      interactionRef.current = { kind: 'laser' };
      return;
    }

    if (tool === 'pen' || tool === 'hl' || tool === 'hs') {
      const snapped = snapPoint(pt, page.snap && tool !== 'hs');
      const isHl = tool === 'hl';
      committedStrokeIdRef.current = null;
      activeStrokeRef.current = {
        id: createId('str'),
        p: [snapped],
        c: board.activeColor,
        w: isHl ? board.hlWidth : board.penWidth,
        a: isHl ? 0.34 : 1,
      };
      interactionRef.current = {
        kind: 'draw',
        tool,
        startedAt: Date.now(),
        points: [snapped],
      };
      scheduleRender();
      return;
    }

    if (tool === 'dot') {
      const snapped = snapPoint(pt, page.snap);
      board.commitStroke({
        id: createId('dot'),
        p: [snapped],
        c: board.activeColor,
        w: Math.max(8, board.penWidth * 2),
        a: 1,
      });
      return;
    }

    if (tool === 'er') {
      eraserCursorRef.current = {
        x: pt[0],
        y: pt[1],
        radius: board.eraserWidth / 2,
      };
      const erased = eraseAtPoint(pt);
      interactionRef.current = { kind: 'erase', erasedAny: erased };
      scheduleRender();
      return;
    }

    if (tool === 'bk') {
      handleBucketFill(pt);
      return;
    }

    if (tool === 'text') {
      const hitText = [...page.objects]
        .reverse()
        .find((o) => o.type === 'text' && hitTestObject(o, pt));
      if (hitText) {
        board.setSelection({ kind: 'object', id: hitText.id });
        board.setEditingTextId(hitText.id);
      } else {
        void board.addTextAt(pt[0], pt[1]);
      }
      return;
    }

    if (tool === 'shape') {
      const startPt = snapPoint(pt, page.snap);
      committedShapeIdRef.current = null;
      draftShapeRef.current = buildShapeObject(startPt, [startPt[0] + 24, startPt[1] + 24]);
      interactionRef.current = {
        kind: 'draw-shape',
        startBoard: startPt,
        currentBoard: startPt,
      };
      scheduleRender();
      return;
    }

    // Selection tool ('sel')
    if (board.selection?.kind === 'object') {
      const selected = page.objects.find((o) => o.id === board.selection?.id);
      if (selected && !selected.lock) {
        const handleRadius = Math.max(12, 14 / (fitScale * board.viewport.zoom));
        const handle = hitTestObjectHandles(selected, pt, handleRadius);
        if (handle) {
          const { w, h } = getObjectDisplaySize(selected);
          const cx = selected.x + w / 2;
          const cy = selected.y + h / 2;
          if (handle === 'rot') {
            interactionRef.current = {
              kind: 'rotate-object',
              id: selected.id,
              cx,
              cy,
              startAngle: Math.atan2(pt[1] - cy, pt[0] - cx),
              origR: selected.r,
              moved: false,
            };
          } else {
            interactionRef.current = {
              kind: 'scale-object',
              id: selected.id,
              handle,
              cx,
              cy,
              startDist: Math.max(12, Math.hypot(pt[0] - cx, pt[1] - cy)),
              origK: selected.k,
              origBw: selected.bw,
              origBh: selected.bh,
              moved: false,
            };
          }
          return;
        }
      }
    }

    // Hit-test objects (above first, then background layer)
    const orderedObjs = [
      ...page.objects.filter((o) => o.above).reverse(),
      ...page.objects.filter((o) => !o.above).reverse(),
    ];
    for (const obj of orderedObjs) {
      if (hitTestObject(obj, pt)) {
        board.setSelection({ kind: 'object', id: obj.id });
        const now = Date.now();
        if (
          obj.type === 'text' &&
          lastTapRef.current?.id === obj.id &&
          now - lastTapRef.current.time < 320
        ) {
          lastTapRef.current = null;
          board.setEditingTextId(obj.id);
          return;
        }
        lastTapRef.current = { id: obj.id, time: now };

        if (!obj.lock) {
          interactionRef.current = {
            kind: 'move-object',
            id: obj.id,
            startBoard: pt,
            origX: obj.x,
            origY: obj.y,
            moved: false,
          };
        }
        return;
      }
    }

    // Hit-test strokes top-to-bottom
    for (let i = page.strokes.length - 1; i >= 0; i--) {
      const s = page.strokes[i];
      if (hitTestStroke(s, pt, 12)) {
        board.setSelection({ kind: 'stroke', id: s.id });
        interactionRef.current = {
          kind: 'move-stroke',
          id: s.id,
          origStroke: s,
          startBoard: pt,
          moved: false,
        };
        return;
      }
    }

    board.setSelection(null);
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!page) return;

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, {
        clientX: e.clientX,
        clientY: e.clientY,
      });
    }

    // Handle pinch zoom
    if (pinchRef.current && activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.max(
        20,
        Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY)
      );
      const midX = (pts[0].clientX + pts[1].clientX) / 2;
      const midY = (pts[0].clientY + pts[1].clientY) / 2;
      const pinch = pinchRef.current;
      const nextZoom = Math.min(
        3,
        Math.max(0.4, Number((pinch.startZoom * (dist / pinch.startDist)).toFixed(3)))
      );
      board.setViewport({
        zoom: nextZoom,
        panX: pinch.startPanX + (midX - pinch.startMidX),
        panY: pinch.startPanY + (midY - pinch.startMidY),
      });
      return;
    }

    const pt = clientToBoard(e.clientX, e.clientY);

    if (board.activeTool === 'er' && !interactionRef.current) {
      eraserCursorRef.current = {
        x: pt[0],
        y: pt[1],
        radius: board.eraserWidth / 2,
      };
      scheduleRender();
    }

    const inter = interactionRef.current;
    if (!inter) return;

    switch (inter.kind) {
      case 'pan': {
        board.setViewport((v) => ({
          ...v,
          panX: inter.origPanX + (e.clientX - inter.startClientX),
          panY: inter.origPanY + (e.clientY - inter.startClientY),
        }));
        break;
      }
      case 'spotlight': {
        board.setSpotlight((s) => ({
          ...s,
          x: Math.max(0, Math.min(page.width, pt[0])),
          y: Math.max(0, Math.min(page.height, pt[1])),
        }));
        break;
      }
      case 'laser': {
        laserTrailRef.current.push({ x: pt[0], y: pt[1], time: performance.now() });
        ensureLaserLoop();
        break;
      }
      case 'draw': {
        const last = inter.points[inter.points.length - 1];
        if (!last || Math.hypot(pt[0] - last[0], pt[1] - last[1]) >= 2.2) {
          inter.points.push(pt);
          if (activeStrokeRef.current) {
            activeStrokeRef.current = {
              ...activeStrokeRef.current,
              p: [...inter.points],
            };
            scheduleRender();
          }
        }
        break;
      }
      case 'erase': {
        eraserCursorRef.current = {
          x: pt[0],
          y: pt[1],
          radius: board.eraserWidth / 2,
        };
        const removed = eraseAtPoint(pt);
        if (removed) {
          interactionRef.current = { kind: 'erase', erasedAny: true };
        }
        scheduleRender();
        break;
      }
      case 'draw-shape': {
        const endPt = snapPoint(pt, page.snap);
        draftShapeRef.current = buildShapeObject(inter.startBoard, endPt);
        interactionRef.current = {
          kind: 'draw-shape',
          startBoard: inter.startBoard,
          currentBoard: endPt,
        };
        scheduleRender();
        break;
      }
      case 'move-object': {
        const dx = pt[0] - inter.startBoard[0];
        const dy = pt[1] - inter.startBoard[1];
        const [nx, ny] = snapPoint([inter.origX + dx, inter.origY + dy], page.snap);
        board.updateObject(inter.id, (o) => ({ ...o, x: nx, y: ny }), false);
        interactionRef.current = { ...inter, moved: true };
        break;
      }
      case 'scale-object': {
        const dist = Math.max(10, Math.hypot(pt[0] - inter.cx, pt[1] - inter.cy));
        const nextK = Math.max(0.25, Math.min(5, inter.origK * (dist / inter.startDist)));
        const nextW = inter.origBw * nextK;
        const nextH = inter.origBh * nextK;
        board.updateObject(
          inter.id,
          (o) => ({
            ...o,
            k: nextK,
            x: inter.cx - nextW / 2,
            y: inter.cy - nextH / 2,
          }),
          false
        );
        interactionRef.current = { ...inter, moved: true };
        break;
      }
      case 'rotate-object': {
        const angle = Math.atan2(pt[1] - inter.cy, pt[0] - inter.cx);
        let nextR = inter.origR + (angle - inter.startAngle);
        if (e.shiftKey) {
          const step = Math.PI / 12;
          nextR = Math.round(nextR / step) * step;
        }
        board.updateObject(inter.id, (o) => ({ ...o, r: nextR }), false);
        interactionRef.current = { ...inter, moved: true };
        break;
      }
      case 'move-stroke': {
        const dx = pt[0] - inter.startBoard[0];
        const dy = pt[1] - inter.startBoard[1];
        const movedStroke = moveStroke(inter.origStroke, dx, dy);
        board.updateStroke(inter.id, () => movedStroke, false);
        interactionRef.current = { ...inter, moved: true };
        break;
      }
    }
  };

  const finishPointer = (e: PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }

    const inter = interactionRef.current;
    interactionRef.current = null;
    if (!inter) return;

    switch (inter.kind) {
      case 'draw': {
        const draft = activeStrokeRef.current;
        if (draft && inter.points.length > 0) {
          const rawEnd = clientToBoard(e.clientX, e.clientY);
          const endPt =
            inter.tool !== 'hs' && page
              ? snapPoint(rawEnd, page.snap)
              : rawEnd;
          const last = inter.points[inter.points.length - 1];
          if (last && Math.hypot(endPt[0] - last[0], endPt[1] - last[1]) >= 0.5) {
            inter.points.push(endPt);
          }

          let finalStroke: Stroke;
          if (inter.tool === 'hs') {
            const recognized = recognizeSmartStroke(inter.points);
            finalStroke = {
              ...draft,
              p: recognized.points,
              z: recognized.closed,
            };
          } else {
            finalStroke = {
              ...draft,
              p: [...inter.points],
            };
          }

          activeStrokeRef.current = finalStroke;
          committedStrokeIdRef.current = finalStroke.id;
          board.commitStroke(finalStroke);
          scheduleRender();
        } else {
          activeStrokeRef.current = null;
          scheduleRender();
        }
        break;
      }
      case 'erase': {
        if (inter.erasedAny) {
          board.commitHistorySnapshot();
        }
        break;
      }
      case 'draw-shape': {
        const created = draftShapeRef.current;
        if (created) {
          committedShapeIdRef.current = created.id;
          board.addObject(created, true);
        } else {
          draftShapeRef.current = null;
        }
        scheduleRender();
        break;
      }
      case 'move-object':
      case 'scale-object':
      case 'rotate-object':
      case 'move-stroke': {
        if (inter.moved) {
          board.commitHistorySnapshot();
        }
        break;
      }
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      board.setViewport((v) => ({
        ...v,
        zoom: Math.min(3, Math.max(0.4, Number((v.zoom + delta).toFixed(2)))),
      }));
    } else {
      board.setViewport((v) => ({
        ...v,
        panX: v.panX - e.deltaX,
        panY: v.panY - e.deltaY,
      }));
    }
  };

  if (!page) return null;

  const baseW = page.width * fitScale;
  const baseH = page.height * fitScale;
  const editingObj = board.editingTextId
    ? page.objects.find((o) => o.id === board.editingTextId && o.type === 'text')
    : undefined;
  const editingTextData = editingObj
    ? (editingObj.data as unknown as TextObjectData)
    : undefined;

  const cursorStyle =
    board.activeTool === 'sel'
      ? 'default'
      : board.activeTool === 'text'
        ? 'text'
        : board.activeTool === 'er'
          ? 'none'
          : 'crosshair';

  return (
    <div
      ref={stageRef}
      className="wb-stage"
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      onPointerLeave={() => {
        eraserCursorRef.current = null;
        if (board.activeTool === 'er') scheduleRender();
      }}
      onWheel={handleWheel}
    >
      {board.activeTool === 'spotlight' && (
        <button
          type="button"
          className="wb-spotlight-exit-pill"
          onClick={() => board.setActiveTool('sel')}
        >
          خاموش کردن نورافکن (Esc)
        </button>
      )}

      <div
        className="wb-board-frame"
        style={{
          width: baseW,
          height: baseH,
          transform: `translate(${board.viewport.panX}px, ${board.viewport.panY}px) scale(${board.viewport.zoom})`,
          cursor: cursorStyle,
        }}
      >
        <canvas ref={canvasRef} className="wb-board-canvas" />

        {board.activeTool === 'spotlight' && (
          <svg
            className="wb-spotlight-layer"
            width="100%"
            height="100%"
            viewBox={`0 0 ${page.width} ${page.height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <mask id="wb-spotlight-mask">
                <rect width={page.width} height={page.height} fill="#ffffff" />
                <circle
                  cx={board.spotlight.x}
                  cy={board.spotlight.y}
                  r={board.spotlight.radius}
                  fill="#000000"
                />
              </mask>
            </defs>
            <rect
              width={page.width}
              height={page.height}
              fill="rgba(15, 23, 42, 0.78)"
              mask="url(#wb-spotlight-mask)"
            />
          </svg>
        )}

        {editingObj && editingTextData && (
          <div
            className="wb-text-editor-box"
            style={{
              left: `${(editingObj.x / page.width) * 100}%`,
              top: `${(editingObj.y / page.height) * 100}%`,
              width: `${((editingObj.bw * editingObj.k) / page.width) * 100}%`,
              minWidth: 180,
            }}
          >
            <textarea
              autoFocus
              className="wb-text-editor-input"
              value={editingTextData.text}
              style={{
                fontFamily: `'${editingTextData.fontId || 'F2'}', Tahoma, sans-serif`,
                fontSize: Math.max(
                  14,
                  Math.round(editingTextData.fontSize * fitScale)
                ),
                fontWeight: editingTextData.bold ? 700 : 400,
              }}
              onChange={(ev) => {
                const value = ev.target.value;
                board.updateObject(
                  editingObj.id,
                  (o) => ({
                    ...o,
                    data: { ...o.data, text: value },
                  }),
                  false
                );
              }}
              onKeyDown={(ev) => {
                if (ev.key === 'Escape') {
                  ev.stopPropagation();
                  board.setEditingTextId(null);
                  board.commitHistorySnapshot();
                }
              }}
            />
            <div className="wb-text-editor-actions">
              <button
                type="button"
                style={{
                  minHeight: 34,
                  background: 'var(--primary)',
                  color: '#ffffff',
                  borderColor: 'var(--primary)',
                }}
                onClick={() => {
                  board.setEditingTextId(null);
                  board.commitHistorySnapshot();
                }}
              >
                <IconCheck size={16} />
                <span>تایید متن</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 34, background: 'var(--surface)' }}
                title="کوچک‌تر کردن قلم"
                onClick={() =>
                  board.setTextFontSize(Math.max(10, editingTextData.fontSize - 2), false)
                }
              >
                A−
              </button>
              <span className="wb-save-pill" style={{ background: 'var(--surface)' }}>
                {fa(editingTextData.fontSize)} px
              </span>
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 34, background: 'var(--surface)' }}
                title="بزرگ‌تر کردن قلم"
                onClick={() =>
                  board.setTextFontSize(Math.min(96, editingTextData.fontSize + 2), false)
                }
              >
                A+
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
