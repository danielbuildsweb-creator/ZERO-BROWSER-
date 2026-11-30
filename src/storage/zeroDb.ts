import {
  BookmarkItem,
  BrowserTab,
  HistoryEntry,
  QuickAccessShortcut,
  ZeroSettings,
} from '../types/browser';
import { createBrowserTab, filterPersistableTabs } from '../engine/browserEngine';

const DB_NAME = 'zero-browser-db';
const DB_VERSION = 1;

const SETTINGS_STORAGE_KEY = 'zero.settings.v1';
const ACTIVE_TAB_STORAGE_KEY = 'zero.activeTabId.v1';
const SEEDED_FLAG_KEY = 'zero.seeded.v1';
const SHORTCUTS_V2_FLAG_KEY = 'zero.shortcuts.v2';

export const DEFAULT_SETTINGS: ZeroSettings = {
  defaultSearchEngine: 'google',
  showQuickAccessOnHome: true,
  showRecentActivityOnHome: true,
  showBookmarksOnHome: true,
  appearanceContrast: 'obsidian',
  viewportModePreference: 'mobile',
  privateBrowsingDefault: false,
  cookiePolicy: 'block-third-party',
  adBlockingEnabled: true,
  popupProtectionEnabled: true,
  trackerProtectionEnabled: true,
  redirectProtectionEnabled: true,
  openLinksInNewTab: false,
  preserveTabsAcrossSessions: true,
  downloadBehavior: 'ask',
  sitePermissions: {
    camera: 'ask',
    microphone: 'ask',
    location: 'ask',
  },
  connectionMode: 'direct',
  selectedRegion: 'US',
  proxyConfig: {
    host: '',
    port: '8080',
    protocol: 'HTTPS',
    requiresAuth: false,
    username: '',
    updatedAt: null,
  },
};

export const DEFAULT_SHORTCUTS: QuickAccessShortcut[] = [
  { id: 'sc-google', title: 'Google', url: 'https://www.google.com/', iconKey: 'google', createdAt: 1 },
  { id: 'sc-youtube', title: 'YouTube', url: 'https://www.youtube.com/', iconKey: 'youtube', createdAt: 2 },
  { id: 'sc-facebook', title: 'Facebook', url: 'https://www.facebook.com/', iconKey: 'facebook', createdAt: 3 },
  { id: 'sc-reddit', title: 'Reddit', url: 'https://www.reddit.com/', iconKey: 'reddit', createdAt: 4 },
  { id: 'sc-linkedin', title: 'LinkedIn', url: 'https://www.linkedin.com/', iconKey: 'linkedin', createdAt: 5 },
  { id: 'sc-wikipedia', title: 'Wikipedia', url: 'https://www.wikipedia.org/', iconKey: 'wikipedia', createdAt: 6 },
  { id: 'sc-x', title: 'X', url: 'https://x.com/', iconKey: 'x', createdAt: 7 },
];

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'bm-wikipedia',
    title: 'Wikipedia',
    url: 'https://www.wikipedia.org',
    folder: 'Reading',
    favicon: 'https://www.google.com/s2/favicons?domain=wikipedia.org&sz=64',
    createdAt: Date.now() - 86400_000,
  },
  {
    id: 'bm-duckduckgo',
    title: 'DuckDuckGo Privacy Search',
    url: 'https://duckduckgo.com',
    folder: 'Tools',
    favicon: 'https://www.google.com/s2/favicons?domain=duckduckgo.com&sz=64',
    createdAt: Date.now() - 43200_000,
  },
];

type StoreName = 'tabs' | 'bookmarks' | 'history' | 'shortcuts';

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openZeroDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB is unavailable in this environment'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('tabs')) {
        db.createObjectStore('tabs', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('bookmarks')) {
        db.createObjectStore('bookmarks', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('history')) {
        db.createObjectStore('history', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('shortcuts')) {
        db.createObjectStore('shortcuts', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  const db = await openZeroDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading ${storeName}`));
  });
}

async function replaceStoreItems<T>(storeName: StoreName, items: T[]): Promise<void> {
  const db = await openZeroDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed writing ${storeName}`));
  });
}

export function loadSettings(): ZeroSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ZeroSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      sitePermissions: {
        ...DEFAULT_SETTINGS.sitePermissions,
        ...(parsed.sitePermissions ?? {}),
      },
      proxyConfig: {
        ...DEFAULT_SETTINGS.proxyConfig,
        ...(parsed.proxyConfig ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ZeroSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

export function loadActiveTabId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_TAB_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveActiveTabId(tabId: string, tabs?: BrowserTab[]): void {
  try {
    const target = tabs?.find((t) => t.id === tabId);
    if (target?.isPrivate) {
      // Never persist a private tab as the active startup tab
      const fallbackStandard = tabs?.find((t) => !t.isPrivate);
      if (fallbackStandard) {
        localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, fallbackStandard.id);
      } else {
        localStorage.removeItem(ACTIVE_TAB_STORAGE_KEY);
      }
      return;
    }
    localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, tabId);
  } catch {
    // Ignore storage errors
  }
}

export interface InitialHydratedState {
  settings: ZeroSettings;
  tabs: BrowserTab[];
  activeTabId: string;
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  shortcuts: QuickAccessShortcut[];
}

export async function hydrateZeroState(): Promise<InitialHydratedState> {
  const settings = loadSettings();
  const initialTab = createBrowserTab({
    id: 'tab-initial',
    url: 'zero://start',
    title: 'New Tab',
    isPrivate: settings.privateBrowsingDefault,
  });

  try {
    const isAlreadySeeded = localStorage.getItem(SEEDED_FLAG_KEY) === '1';

    let [tabs, bookmarks, history, shortcuts] = await Promise.all([
      getAllFromStore<BrowserTab>('tabs'),
      getAllFromStore<BookmarkItem>('bookmarks'),
      getAllFromStore<HistoryEntry>('history'),
      getAllFromStore<QuickAccessShortcut>('shortcuts'),
    ]);

    if (!isAlreadySeeded) {
      if (shortcuts.length === 0) {
        shortcuts = DEFAULT_SHORTCUTS;
        await replaceStoreItems('shortcuts', shortcuts);
      }
      if (bookmarks.length === 0) {
        bookmarks = DEFAULT_BOOKMARKS;
        await replaceStoreItems('bookmarks', bookmarks);
      }
      if (tabs.length === 0) {
        tabs = [initialTab];
        await replaceStoreItems('tabs', filterPersistableTabs(tabs));
      }
      localStorage.setItem(SEEDED_FLAG_KEY, '1');
      localStorage.setItem(SHORTCUTS_V2_FLAG_KEY, '1');
    } else if (localStorage.getItem(SHORTCUTS_V2_FLAG_KEY) !== '1') {
      // Non-destructively insert Facebook shortcut once for existing users upgrading to v2
      const hasFacebook = shortcuts.some(
        (s) => s.id === 'sc-facebook' || s.url.toLowerCase().includes('facebook.com')
      );
      if (!hasFacebook) {
        const facebookDefault = DEFAULT_SHORTCUTS.find((s) => s.id === 'sc-facebook');
        if (facebookDefault) {
          const insertAt = Math.min(2, shortcuts.length);
          shortcuts = [
            ...shortcuts.slice(0, insertAt),
            facebookDefault,
            ...shortcuts.slice(insertAt),
          ];
          await replaceStoreItems('shortcuts', shortcuts);
        }
      }
      localStorage.setItem(SHORTCUTS_V2_FLAG_KEY, '1');
    }

    // Never restore private tabs from previous sessions
    const hadPrivateTabs = tabs.some((t) => t.isPrivate);
    tabs = filterPersistableTabs(tabs);

    if (!settings.preserveTabsAcrossSessions || tabs.length === 0) {
      tabs = [initialTab];
      await replaceStoreItems('tabs', filterPersistableTabs(tabs));
    } else if (hadPrivateTabs) {
      await replaceStoreItems('tabs', tabs);
    }

    const storedActiveId = loadActiveTabId();
    const activeTabId =
      storedActiveId && tabs.some((t) => t.id === storedActiveId) ? storedActiveId : tabs[0].id;

    history.sort((a, b) => b.visitedAt - a.visitedAt);
    bookmarks.sort((a, b) => b.createdAt - a.createdAt);
    shortcuts.sort((a, b) => a.createdAt - b.createdAt);

    return {
      settings,
      tabs,
      activeTabId,
      bookmarks,
      history,
      shortcuts,
    };
  } catch {
    return {
      settings,
      tabs: [initialTab],
      activeTabId: initialTab.id,
      bookmarks: DEFAULT_BOOKMARKS,
      history: [],
      shortcuts: DEFAULT_SHORTCUTS,
    };
  }
}

export async function persistTabs(tabs: BrowserTab[]): Promise<void> {
  try {
    // Only non-private tabs are eligible for persistent IndexedDB storage
    await replaceStoreItems('tabs', filterPersistableTabs(tabs));
  } catch {
    // Graceful no-op fallback
  }
}

export async function persistBookmarks(bookmarks: BookmarkItem[]): Promise<void> {
  try {
    await replaceStoreItems('bookmarks', bookmarks);
  } catch {
    // Graceful no-op fallback
  }
}

export async function persistHistory(history: HistoryEntry[]): Promise<void> {
  try {
    await replaceStoreItems('history', history);
  } catch {
    // Graceful no-op fallback
  }
}

export async function persistShortcuts(shortcuts: QuickAccessShortcut[]): Promise<void> {
  try {
    await replaceStoreItems('shortcuts', shortcuts);
  } catch {
    // Graceful no-op fallback
  }
}

export interface ClearSiteDataResult {
  clearedCachesCount: number;
  clearedSameOriginCookies: number;
  cacheApiSupported: boolean;
}

/**
 * Clears runtime-accessible Cache Storage and same-origin non-HttpOnly cookies.
 * Cross-origin website cookies inside Telegram WebView remain managed by the host WebView.
 */
export async function clearSupportedSiteAndCacheData(): Promise<ClearSiteDataResult> {
  let clearedCachesCount = 0;
  let cacheApiSupported = false;

  if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
    cacheApiSupported = true;
    try {
      const keys = await caches.keys();
      await Promise.all(
        keys.map(async (key) => {
          const deleted = await caches.delete(key);
          if (deleted) clearedCachesCount += 1;
        })
      );
    } catch {
      // Ignore restricted cache environments
    }
  }

  let clearedSameOriginCookies = 0;
  if (typeof document !== 'undefined' && typeof document.cookie === 'string' && document.cookie) {
    try {
      const cookies = document.cookie.split(';');
      for (const cookie of cookies) {
        const eqIdx = cookie.indexOf('=');
        const name = (eqIdx > -1 ? cookie.slice(0, eqIdx) : cookie).trim();
        if (!name) continue;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
        clearedSameOriginCookies += 1;
      }
    } catch {
      // Ignore cookie write errors
    }
  }

  return {
    clearedCachesCount,
    clearedSameOriginCookies,
    cacheApiSupported,
  };
}
