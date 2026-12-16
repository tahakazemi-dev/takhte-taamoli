export {
  createDefaultPage,
  useBoardController,
  type BoardController,
  type SaveStatus,
  type SpotlightState,
  type ViewportState,
} from './boardStore';
export {
  GRID_SIZE,
  getObjectDisplaySize,
  getStrokeBounds,
  hitTestObject,
  hitTestObjectHandles,
  hitTestStroke,
  moveStroke,
  snapPoint,
  snapValue,
  worldToObjectLocal,
  type HandleKind,
  type Rect,
} from './geometry';
export { HistoryManager, type WorkspaceSnapshot } from './history';
export { createId } from './id';
export { BoardImageCache } from './imageCache';
export { renderBoardPage, type LaserPoint, type RenderOptions } from './renderer';
export { recognizeSmartStroke } from './smartShape';
