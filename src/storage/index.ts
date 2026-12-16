import {
  clearWorkspaceInDb,
  deleteAssetBlob,
  loadAssetBlob,
  loadWorkspaceFromDb,
  saveAssetBlob,
  saveWorkspaceToDb,
  type PersistedWorkspace,
} from './indexedDb';
import {
  DEFAULT_PREFERENCES,
  clampSidebarWidth,
  clampTextFontSize,
  loadPreferences,
  savePreferences,
  type WorkspacePreferences,
} from './preferences';
import { exportPageAsPng, exportProjectJson, importProjectJson } from './projectIO';

export type { PersistedWorkspace, WorkspacePreferences };
export {
  DEFAULT_PREFERENCES,
  clampSidebarWidth,
  clampTextFontSize,
  clearWorkspaceInDb,
  deleteAssetBlob,
  exportPageAsPng,
  exportProjectJson,
  importProjectJson,
  loadAssetBlob,
  loadPreferences,
  loadWorkspaceFromDb,
  saveAssetBlob,
  savePreferences,
  saveWorkspaceToDb,
};

export interface StorageAdapter {
  readonly saveWorkspace: (workspace: PersistedWorkspace) => Promise<void>;
  readonly loadWorkspace: () => Promise<PersistedWorkspace | null>;
  readonly clearWorkspace: () => Promise<void>;
  readonly savePreferences: (partial: Partial<WorkspacePreferences>) => WorkspacePreferences;
  readonly loadPreferences: () => WorkspacePreferences;
}

export const storageAdapter: StorageAdapter = {
  saveWorkspace: saveWorkspaceToDb,
  loadWorkspace: loadWorkspaceFromDb,
  clearWorkspace: clearWorkspaceInDb,
  savePreferences,
  loadPreferences,
};
