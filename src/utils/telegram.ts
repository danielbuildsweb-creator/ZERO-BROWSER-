import type { TelegramWebApp } from '../types/telegram';

const ZERO_OBSIDIAN_HEX = '#08090B';
const CLOUD_STORAGE_MAX_BYTES = 4096;

export interface TelegramViewportInput {
  isTelegram: boolean;
  safeAreaTop?: number;
  contentSafeAreaTop?: number;
  safeAreaBottom?: number;
  viewportHeight?: number;
  viewportStableHeight?: number;
}

export interface ComputedTelegramViewport {
  topInsetPx: number;
  bottomInsetPx: number;
  viewportHeightCss: string;
}

export function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  return window.Telegram?.WebApp ?? null;
}

/**
 * Distinguishes real Telegram Mini App launches from standard web browsers.
 * telegram-web-app.js still defines a stub WebApp object in Safari/Chrome with
 * empty initData and platform === 'unknown'.
 */
export function isTelegramMiniApp(webApp: TelegramWebApp | null = getTelegramWebApp()): boolean {
  if (!webApp) return false;
  const hasInitData = typeof webApp.initData === 'string' && webApp.initData.trim().length > 0;
  const hasKnownPlatform =
    typeof webApp.platform === 'string' &&
    webApp.platform.trim().length > 0 &&
    webApp.platform !== 'unknown';
  return hasInitData || hasKnownPlatform;
}

export function computeTelegramViewportMetrics(
  input: TelegramViewportInput
): ComputedTelegramViewport {
  if (!input.isTelegram) {
    return {
      topInsetPx: 0,
      bottomInsetPx: 0,
      viewportHeightCss: '100dvh',
    };
  }

  const safeTop = Math.max(0, Math.round(input.safeAreaTop ?? 0));
  const contentTop = Math.max(0, Math.round(input.contentSafeAreaTop ?? 0));
  const safeBottom = Math.max(0, Math.round(input.safeAreaBottom ?? 0));

  // Prefer dynamic viewportHeight so iOS keyboard appearance shrinks the layout cleanly
  const activeHeight =
    typeof input.viewportHeight === 'number' && input.viewportHeight > 0
      ? Math.round(input.viewportHeight)
      : typeof input.viewportStableHeight === 'number' && input.viewportStableHeight > 0
        ? Math.round(input.viewportStableHeight)
        : 0;

  return {
    topInsetPx: safeTop + contentTop,
    bottomInsetPx: safeBottom,
    viewportHeightCss: activeHeight > 0 ? `${activeHeight}px` : 'var(--tg-viewport-height, 100dvh)',
  };
}

export function syncTelegramViewportCssVars(webApp: TelegramWebApp | null = getTelegramWebApp()): void {
  if (typeof document === 'undefined') return;
  const rootStyle = document.documentElement.style;
  const active = isTelegramMiniApp(webApp);

  const metrics = computeTelegramViewportMetrics({
    isTelegram: active,
    safeAreaTop: webApp?.safeAreaInset?.top,
    contentSafeAreaTop: webApp?.contentSafeAreaInset?.top,
    safeAreaBottom: webApp?.safeAreaInset?.bottom,
    viewportHeight: webApp?.viewportHeight,
    viewportStableHeight: webApp?.viewportStableHeight,
  });

  rootStyle.setProperty('--zero-tg-safe-top', `${metrics.topInsetPx}px`);
  rootStyle.setProperty('--zero-tg-safe-bottom', `${metrics.bottomInsetPx}px`);
  rootStyle.setProperty('--zero-viewport-height', metrics.viewportHeightCss);
}

export function initTelegramMiniApp(): { active: boolean; cleanup: () => void } {
  const webApp = getTelegramWebApp();
  if (!isTelegramMiniApp(webApp) || !webApp) {
    syncTelegramViewportCssVars(null);
    return { active: false, cleanup: () => {} };
  }

  try {
    webApp.ready();
    webApp.expand();
    webApp.setHeaderColor?.(ZERO_OBSIDIAN_HEX);
    webApp.setBackgroundColor?.(ZERO_OBSIDIAN_HEX);
    webApp.setBottomBarColor?.(ZERO_OBSIDIAN_HEX);
  } catch {
    // Ignore unsupported older Telegram client versions
  }

  const handleViewportOrInsetChange = () => {
    syncTelegramViewportCssVars(webApp);
  };

  handleViewportOrInsetChange();

  webApp.onEvent?.('viewportChanged', handleViewportOrInsetChange);
  webApp.onEvent?.('safeAreaChanged', handleViewportOrInsetChange);
  webApp.onEvent?.('contentSafeAreaChanged', handleViewportOrInsetChange);

  if (typeof document !== 'undefined') {
    document.documentElement.dataset.zeroHost = 'telegram-mini-app';
  }

  return {
    active: true,
    cleanup: () => {
      webApp.offEvent?.('viewportChanged', handleViewportOrInsetChange);
      webApp.offEvent?.('safeAreaChanged', handleViewportOrInsetChange);
      webApp.offEvent?.('contentSafeAreaChanged', handleViewportOrInsetChange);
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.zeroHost;
      }
    },
  };
}

export function setTelegramVerticalSwipesEnabled(enabled: boolean): void {
  const webApp = getTelegramWebApp();
  if (!isTelegramMiniApp(webApp) || !webApp) return;
  try {
    if (enabled) {
      webApp.enableVerticalSwipes?.();
    } else {
      webApp.disableVerticalSwipes?.();
    }
  } catch {
    // Ignore unsupported older Telegram versions
  }
}

/**
 * Registers a single Telegram BackButton listener with deterministic cleanup so
 * re-renders never attach duplicate callbacks.
 */
export function bindTelegramBackButton(shouldShow: boolean, onBack: () => void): () => void {
  const webApp = getTelegramWebApp();
  const backButton = webApp?.BackButton;
  if (!isTelegramMiniApp(webApp) || !backButton) {
    return () => {};
  }

  try {
    if (shouldShow) {
      backButton.onClick(onBack);
      backButton.show();
    } else {
      backButton.hide();
    }
  } catch {
    return () => {};
  }

  return () => {
    try {
      if (shouldShow) {
        backButton.offClick(onBack);
      }
    } catch {
      // Ignore cleanup errors
    }
  };
}

export function canUseTelegramCloudStorage(
  webApp: TelegramWebApp | null = getTelegramWebApp()
): boolean {
  if (!isTelegramMiniApp(webApp) || !webApp?.CloudStorage) return false;
  if (typeof webApp.isVersionAtLeast === 'function') {
    return webApp.isVersionAtLeast('6.9');
  }
  return true;
}

export function getUtf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

/**
 * Optional, non-blocking backup helper for Telegram CloudStorage (4096 bytes/key limit).
 * Never replaces or blocks primary IndexedDB / localStorage storage.
 */
export function saveBackupToTelegramCloud<T>(key: string, payload: T): Promise<boolean> {
  const webApp = getTelegramWebApp();
  if (!canUseTelegramCloudStorage(webApp) || !webApp?.CloudStorage) {
    return Promise.resolve(false);
  }

  let serialized: string;
  try {
    serialized = JSON.stringify(payload);
  } catch {
    return Promise.resolve(false);
  }

  if (getUtf8ByteLength(serialized) > CLOUD_STORAGE_MAX_BYTES) {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    try {
      webApp.CloudStorage!.setItem(key, serialized, (error, stored) => {
        resolve(!error && stored !== false);
      });
    } catch {
      resolve(false);
    }
  });
}

export function loadBackupFromTelegramCloud<T>(key: string): Promise<T | null> {
  const webApp = getTelegramWebApp();
  if (!canUseTelegramCloudStorage(webApp) || !webApp?.CloudStorage) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      webApp.CloudStorage!.getItem(key, (error, raw) => {
        if (error || !raw) {
          resolve(null);
          return;
        }
        try {
          resolve(JSON.parse(raw) as T);
        } catch {
          resolve(null);
        }
      });
    } catch {
      resolve(null);
    }
  });
}
