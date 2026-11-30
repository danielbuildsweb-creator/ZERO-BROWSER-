import { getTelegramWebApp, isTelegramMiniApp } from './telegram';

export type HapticKind =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'selection'
  | 'success'
  | 'warning'
  | 'error';

let lastHapticTimestamp = 0;
const HAPTIC_MIN_INTERVAL_MS = 45;

/**
 * Triggers subtle tactile feedback, preferring Telegram WebApp HapticFeedback
 * when running inside Telegram Mini Apps and falling back to navigator.vibrate
 * on supported web browsers. Throttled to avoid excessive vibration.
 */
export function triggerHaptic(pattern: HapticKind = 'light'): void {
  if (typeof window === 'undefined') return;

  const now = Date.now();
  if (now - lastHapticTimestamp < HAPTIC_MIN_INTERVAL_MS) return;
  lastHapticTimestamp = now;

  try {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const webApp = getTelegramWebApp();
    if (isTelegramMiniApp(webApp) && webApp?.HapticFeedback) {
      if (pattern === 'selection') {
        webApp.HapticFeedback.selectionChanged();
      } else if (pattern === 'success' || pattern === 'warning' || pattern === 'error') {
        webApp.HapticFeedback.notificationOccurred(pattern);
      } else {
        webApp.HapticFeedback.impactOccurred(pattern);
      }
      return;
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      if (pattern === 'error' || pattern === 'warning') {
        navigator.vibrate([12, 30, 12]);
      } else if (pattern === 'medium' || pattern === 'heavy' || pattern === 'success') {
        navigator.vibrate(14);
      } else {
        navigator.vibrate(7);
      }
    }
  } catch {
    // Ignore unsupported environments
  }
}
