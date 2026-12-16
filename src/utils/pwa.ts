import { useCallback, useEffect, useRef, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: readonly string[];
  readonly userChoice: Promise<{
    readonly outcome: 'accepted' | 'dismissed';
    readonly platform: string;
  }>;
  prompt(): Promise<void>;
}

interface NavigatorWithStandalone extends Navigator {
  readonly standalone?: boolean;
}

export interface PwaStatus {
  readonly isStandalone: boolean;
  readonly isIos: boolean;
  readonly canInstallPrompt: boolean;
  readonly showInstallOption: boolean;
  readonly isOffline: boolean;
  readonly updateAvailable: boolean;
  readonly triggerInstall: () => Promise<'accepted' | 'dismissed' | 'ios-guide' | 'unavailable'>;
  readonly applyUpdate: () => void;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as NavigatorWithStandalone;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function detectIos(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /iPhone|iPad|iPod/i.test(ua);
}

export async function registerServiceWorker(
  onUpdateAvailable: (registration: ServiceWorkerRegistration) => void
): Promise<ServiceWorkerRegistration | null> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('./sw.js', {
      scope: './',
    });

    if (registration.waiting) {
      onUpdateAvailable(registration);
    }

    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          onUpdateAvailable(registration);
        }
      });
    });

    return registration;
  } catch {
    return null;
  }
}

export function usePwaStatus(): PwaStatus {
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandalone());
  const [isIos] = useState<boolean>(() => detectIos());
  const [canInstallPrompt, setCanInstallPrompt] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      setCanInstallPrompt(true);
    };

    const onAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanInstallPrompt(false);
      setIsStandalone(true);
    };

    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = (ev: MediaQueryListEvent) => {
      setIsStandalone(ev.matches || detectStandalone());
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    mediaQuery.addEventListener('change', onDisplayModeChange);

    void registerServiceWorker((reg) => {
      swRegRef.current = reg;
      setUpdateAvailable(true);
    }).then((reg) => {
      if (reg) swRegRef.current = reg;
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      mediaQuery.removeEventListener('change', onDisplayModeChange);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isStandalone) return 'unavailable' as const;

    const promptEvent = deferredPromptRef.current;
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPromptRef.current = null;
        setCanInstallPrompt(false);
      }
      return choice.outcome;
    }

    if (isIos) {
      return 'ios-guide' as const;
    }

    return 'unavailable' as const;
  }, [isIos, isStandalone]);

  const applyUpdate = useCallback(() => {
    const reg = swRegRef.current;
    const waiting = reg?.waiting;
    if (!waiting) {
      window.location.reload();
      return;
    }

    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });

    waiting.postMessage({ type: 'SKIP_WAITING' });
  }, []);

  const showInstallOption = !isStandalone && (canInstallPrompt || isIos);

  return {
    isStandalone,
    isIos,
    canInstallPrompt,
    showInstallOption,
    isOffline,
    updateAvailable,
    triggerInstall,
    applyUpdate,
  };
}
