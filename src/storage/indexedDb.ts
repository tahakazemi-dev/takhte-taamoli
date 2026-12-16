import type { BoardPage } from '@/types/board';

const DB_NAME = 'takhte-taamoli-db';
const DB_VERSION = 1;
const STORE_WORKSPACE = 'workspace';
const STORE_ASSETS = 'assets';
const WORKSPACE_RECORD_ID = 'current';

export interface PersistedWorkspace {
  readonly version: number;
  readonly savedAt: number;
  readonly activePageIndex: number;
  readonly pages: readonly BoardPage[];
}

interface WorkspaceRecord extends PersistedWorkspace {
  readonly id: string;
}

interface AssetRecord {
  readonly id: string;
  readonly blob: Blob;
  readonly mimeType: string;
  readonly createdAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_WORKSPACE)) {
          db.createObjectStore(STORE_WORKSPACE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_ASSETS)) {
          db.createObjectStore(STORE_ASSETS, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

export async function saveWorkspaceToDb(workspace: PersistedWorkspace): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_WORKSPACE, 'readwrite');
      const store = tx.objectStore(STORE_WORKSPACE);
      const record: WorkspaceRecord = {
        id: WORKSPACE_RECORD_ID,
        version: workspace.version,
        savedAt: workspace.savedAt,
        activePageIndex: workspace.activePageIndex,
        pages: workspace.pages,
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadWorkspaceFromDb(): Promise<PersistedWorkspace | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise<PersistedWorkspace | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_WORKSPACE, 'readonly');
      const store = tx.objectStore(STORE_WORKSPACE);
      const req = store.get(WORKSPACE_RECORD_ID);

      req.onsuccess = () => {
        const record = req.result as WorkspaceRecord | undefined;
        if (!record || !Array.isArray(record.pages) || record.pages.length === 0) {
          resolve(null);
          return;
        }
        resolve({
          version: record.version,
          savedAt: record.savedAt,
          activePageIndex: record.activePageIndex,
          pages: record.pages,
        });
      };

      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function clearWorkspaceInDb(): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction([STORE_WORKSPACE, STORE_ASSETS], 'readwrite');
      tx.objectStore(STORE_WORKSPACE).delete(WORKSPACE_RECORD_ID);
      tx.objectStore(STORE_ASSETS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveAssetBlob(id: string, blob: Blob): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      const record: AssetRecord = {
        id,
        blob,
        mimeType: blob.type || 'application/octet-stream',
        createdAt: Date.now(),
      };
      tx.objectStore(STORE_ASSETS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadAssetBlob(id: string): Promise<Blob | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise<Blob | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_ASSETS, 'readonly');
      const req = tx.objectStore(STORE_ASSETS).get(id);
      req.onsuccess = () => {
        const record = req.result as AssetRecord | undefined;
        resolve(record?.blob ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteAssetBlob(id: string): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      tx.objectStore(STORE_ASSETS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
