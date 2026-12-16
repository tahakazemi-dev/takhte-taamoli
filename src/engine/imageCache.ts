import { assetUrl } from '@/config/assets.manifest';
import { loadAssetBlob } from '@/storage/indexedDb';

const ASSET_PREFIX = 'asset:';

export class BoardImageCache {
  private readonly loaded = new Map<string, HTMLImageElement>();
  private readonly pending = new Map<string, Promise<HTMLImageElement | null>>();
  private readonly objectUrls = new Map<string, string>();
  private readonly listeners = new Set<() => void>();

  onLoad(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  getImageSync(key: string): HTMLImageElement | null {
    if (!key) return null;
    const hit = this.loaded.get(key);
    if (hit) return hit;

    if (!this.pending.has(key)) {
      void this.loadImageAsync(key);
    }
    return null;
  }

  loadImageAsync(key: string): Promise<HTMLImageElement | null> {
    if (!key) return Promise.resolve(null);
    const hit = this.loaded.get(key);
    if (hit) return Promise.resolve(hit);

    const inflight = this.pending.get(key);
    if (inflight) return inflight;

    const task = this.fetchAndDecode(key).finally(() => {
      this.pending.delete(key);
    });
    this.pending.set(key, task);
    return task;
  }

  private async fetchAndDecode(key: string): Promise<HTMLImageElement | null> {
    try {
      let src: string;
      if (key.startsWith(ASSET_PREFIX)) {
        const assetId = key.slice(ASSET_PREFIX.length);
        const existingObjUrl = this.objectUrls.get(key);
        if (existingObjUrl) {
          src = existingObjUrl;
        } else {
          const blob = await loadAssetBlob(assetId);
          if (!blob) return null;
          const objUrl = URL.createObjectURL(blob);
          this.objectUrls.set(key, objUrl);
          src = objUrl;
        }
      } else {
        src = assetUrl(key);
      }

      const img = await new Promise<HTMLImageElement | null>((resolve) => {
        const el = new Image();
        el.decoding = 'async';
        el.onload = () => resolve(el);
        el.onerror = () => resolve(null);
        el.src = src;
      });

      if (img) {
        this.loaded.set(key, img);
        this.notify();
      }
      return img;
    } catch {
      return null;
    }
  }

  dispose(): void {
    for (const url of this.objectUrls.values()) {
      URL.revokeObjectURL(url);
    }
    this.objectUrls.clear();
    this.loaded.clear();
    this.pending.clear();
    this.listeners.clear();
  }
}
