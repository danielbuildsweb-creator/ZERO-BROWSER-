import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bindTelegramBackButton,
  computeTelegramViewportMetrics,
  getUtf8ByteLength,
  isTelegramMiniApp,
  saveBackupToTelegramCloud,
} from './telegram';
import type { TelegramWebApp } from '../types/telegram';

function createMockWebApp(overrides: Partial<TelegramWebApp> = {}): TelegramWebApp {
  return {
    initData: '',
    platform: 'unknown',
    ready: () => {},
    expand: () => {},
    ...overrides,
  };
}

test('isTelegramMiniApp distinguishes real Telegram host from standard browser stub', () => {
  assert.equal(isTelegramMiniApp(null), false);
  assert.equal(isTelegramMiniApp(createMockWebApp({ initData: '', platform: 'unknown' })), false);
  assert.equal(isTelegramMiniApp(createMockWebApp({ initData: '', platform: 'ios' })), true);
  assert.equal(
    isTelegramMiniApp(createMockWebApp({ initData: 'query_id=123&user=%7B%7D', platform: 'unknown' })),
    true
  );
});

test('computeTelegramViewportMetrics calculates safe areas and keyboard-aware height', () => {
  assert.deepEqual(
    computeTelegramViewportMetrics({
      isTelegram: false,
      safeAreaTop: 59,
      contentSafeAreaTop: 44,
      safeAreaBottom: 34,
      viewportHeight: 700,
    }),
    {
      topInsetPx: 0,
      bottomInsetPx: 0,
      viewportHeightCss: '100dvh',
    }
  );

  assert.deepEqual(
    computeTelegramViewportMetrics({
      isTelegram: true,
      safeAreaTop: 59,
      contentSafeAreaTop: 44,
      safeAreaBottom: 34,
      viewportHeight: 512,
      viewportStableHeight: 844,
    }),
    {
      topInsetPx: 103,
      bottomInsetPx: 34,
      viewportHeightCss: '512px',
    }
  );
});

test('bindTelegramBackButton shows/hides cleanly and cleans up listeners without duplicates', () => {
  let shown = false;
  const listeners = new Set<() => void>();
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;

  (globalThis as unknown as { window: unknown }).window = {
    Telegram: {
      WebApp: createMockWebApp({
        platform: 'ios',
        BackButton: {
          isVisible: false,
          show: () => {
            shown = true;
          },
          hide: () => {
            shown = false;
          },
          onClick: (cb) => listeners.add(cb),
          offClick: (cb) => listeners.delete(cb),
        },
      }),
    },
  };

  try {
    const handler = () => {};
    const cleanup = bindTelegramBackButton(true, handler);
    assert.equal(shown, true);
    assert.equal(listeners.size, 1);

    cleanup();
    assert.equal(listeners.size, 0);

    const cleanupHidden = bindTelegramBackButton(false, handler);
    assert.equal(shown, false);
    cleanupHidden();
  } finally {
    (globalThis as unknown as { window?: unknown }).window = prevWindow;
  }
});

test('saveBackupToTelegramCloud rejects payloads exceeding 4096 bytes cleanly', async () => {
  let setCalled = false;
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;

  (globalThis as unknown as { window: unknown }).window = {
    Telegram: {
      WebApp: createMockWebApp({
        platform: 'ios',
        isVersionAtLeast: () => true,
        CloudStorage: {
          setItem: (_k, _v, cb) => {
            setCalled = true;
            cb?.(null, true);
          },
          getItem: (_k, cb) => cb(null, ''),
          getItems: (_ks, cb) => cb(null, {}),
          removeItem: (_k, cb) => cb?.(null, true),
        },
      }),
    },
  };

  try {
    const oversized = 'x'.repeat(4200);
    assert.ok(getUtf8ByteLength(oversized) > 4096);
    const oversizedResult = await saveBackupToTelegramCloud('zero_bookmarks', oversized);
    assert.equal(oversizedResult, false);
    assert.equal(setCalled, false);

    const smallResult = await saveBackupToTelegramCloud('zero_settings', { ok: true });
    assert.equal(smallResult, true);
    assert.equal(setCalled, true);
  } finally {
    (globalThis as unknown as { window?: unknown }).window = prevWindow;
  }
});
