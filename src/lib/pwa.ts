// PWA registration, install prompt hook, and local preview cache cleanup

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function isElectronDesktop(): boolean {
  return typeof window !== 'undefined' && Boolean(window.sjskksDesktop?.isElectron);
}

export function isCapacitorNative(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.())
  );
}

export function registerOfflinePWA(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (isElectronDesktop() || isCapacitorNative()) return;

  // On localhost / 127.0.0.1 local preview, actively clear any previously registered SW so updates are instant
  const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
  if (isLocal) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    }).catch(() => {});
    if ('caches' in window) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
    }
    return;
  }

  if (window.location.protocol === 'https:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}
