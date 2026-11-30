/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookmarkItem,
  BrowserTab,
  HistoryEntry,
  NavScreen,
  QuickAccessShortcut,
  SearchEngineId,
  ZeroSettings,
} from './types/browser';
import {
  DEFAULT_BOOKMARKS,
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS,
  clearSupportedSiteAndCacheData,
  hydrateZeroState,
  persistBookmarks,
  persistHistory,
  persistShortcuts,
  persistTabs,
  saveActiveTabId,
  saveSettings,
} from './storage/zeroDb';
import {
  closeAllPrivateTabsInList,
  closeTabInList,
  createBrowserTab,
  goBackTabState,
  goForwardTabState,
  navigateTabState,
  webBrowserEngine,
} from './engine/browserEngine';
import { formatHostLabel, getFaviconUrl } from './utils/url';
import { triggerHaptic } from './utils/haptics';
import {
  bindTelegramBackButton,
  initTelegramMiniApp,
  saveBackupToTelegramCloud,
  setTelegramVerticalSwipesEnabled,
} from './utils/telegram';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { StardustCanvas } from './components/StardustCanvas';
import { SplashScreen } from './components/SplashScreen';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { BrowserView } from './components/BrowserView';
import { TabsView } from './components/TabsView';
import { BookmarksHistoryView } from './components/BookmarksHistoryView';
import { SettingsView } from './components/SettingsView';

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [isInitializing, setIsInitializing] = useState(true);
  const [showSplash, setShowSplash] = useState(!autostart);
  const [splashExiting, setSplashExiting] = useState(false);

  const [activeScreen, setActiveScreen] = useState<NavScreen>('home');
  const [libraryTab, setLibraryTab] = useState<'bookmarks' | 'history'>('bookmarks');

  const [settings, setSettings] = useState<ZeroSettings>(DEFAULT_SETTINGS);
  const [tabs, setTabs] = useState<BrowserTab[]>(() => [
    createBrowserTab({ id: 'tab-initial', url: 'zero://start', title: 'New Tab' }),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-initial');
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(DEFAULT_BOOKMARKS);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [shortcuts, setShortcuts] = useState<QuickAccessShortcut[]>(DEFAULT_SHORTCUTS);

  const isOnline = useOnlineStatus();

  useEffect(() => {
    let mounted = true;
    const minSplashMs = autostart ? 0 : 880;
    const startedAt = performance.now();

    hydrateZeroState().then((hydrated) => {
      if (!mounted) return;
      setSettings(hydrated.settings);
      setTabs(hydrated.tabs);
      setActiveTabId(hydrated.activeTabId);
      setBookmarks(hydrated.bookmarks);
      setHistory(hydrated.history);
      setShortcuts(hydrated.shortcuts);
      setIsInitializing(false);

      if (autostart) {
        setShowSplash(false);
        return;
      }

      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, minSplashMs - elapsed);
      window.setTimeout(() => {
        if (!mounted) return;
        setSplashExiting(true);
        window.setTimeout(() => {
          if (mounted) setShowSplash(false);
        }, 240);
      }, remaining);
    });

    return () => {
      mounted = false;
    };
  }, [autostart]);

  // Initialize Telegram Mini App SDK safely (no-op outside Telegram)
  useEffect(() => {
    const { cleanup } = initTelegramMiniApp();
    return cleanup;
  }, []);

  // Prevent accidental swipe-to-close while scrolling web pages inside Browser screen
  useEffect(() => {
    setTelegramVerticalSwipesEnabled(activeScreen !== 'browser');
  }, [activeScreen]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const updateTabs = useCallback((updater: (prev: BrowserTab[]) => BrowserTab[]) => {
    setTabs((prev) => {
      const next = updater(prev);
      void persistTabs(next);
      return next;
    });
  }, []);

  const recordHistory = useCallback(
    (title: string, url: string, isPrivate: boolean, engineUsed?: SearchEngineId) => {
      if (isPrivate || url.startsWith('zero://')) return;
      const entry: HistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        url,
        visitedAt: Date.now(),
        searchEngineUsed: engineUsed,
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 250);
        void persistHistory(next);
        return next;
      });
    },
    []
  );

  const lastNavDispatchRef = useRef<{ url: string; at: number } | null>(null);

  const handleNavigateUrlOrSearch = useCallback(
    (rawInput: string, engineOverride?: SearchEngineId, forceNewTab?: boolean) => {
      const engine = engineOverride ?? settings.defaultSearchEngine;
      const resolved = webBrowserEngine.resolveNavigationTarget(rawInput, engine);
      const now = Date.now();
      if (
        !forceNewTab &&
        activeScreen === 'browser' &&
        activeTab?.url === resolved.url &&
        lastNavDispatchRef.current?.url === resolved.url &&
        now - lastNavDispatchRef.current.at < 350
      ) {
        return;
      }
      lastNavDispatchRef.current = { url: resolved.url, at: now };

      const shouldOpenNewTab =
        forceNewTab ?? (settings.openLinksInNewTab && !!activeTab && activeTab.url !== 'zero://start');

      if (shouldOpenNewTab) {
        const created = createBrowserTab({
          url: resolved.url,
          title: resolved.title,
          isPrivate: settings.privateBrowsingDefault,
        });
        created.isLoading = created.compatibilityStatus === 'embeddable';
        updateTabs((prev) => {
          const next = [...prev, created];
          saveActiveTabId(created.id, next);
          return next;
        });
        setActiveTabId(created.id);
        recordHistory(resolved.title, resolved.url, created.isPrivate, resolved.engineUsed);
      } else if (activeTab) {
        updateTabs((prev) =>
          prev.map((t) =>
            t.id === activeTab.id ? navigateTabState(t, resolved.url, resolved.title) : t
          )
        );
        recordHistory(resolved.title, resolved.url, activeTab.isPrivate, resolved.engineUsed);
      }

      setActiveScreen('browser');
    },
    [
      activeScreen,
      activeTab,
      recordHistory,
      settings.defaultSearchEngine,
      settings.openLinksInNewTab,
      settings.privateBrowsingDefault,
      updateTabs,
    ]
  );

  const handleBack = useCallback(() => {
    if (!activeTab) return;
    updateTabs((prev) => prev.map((t) => (t.id === activeTab.id ? goBackTabState(t) : t)));
  }, [activeTab, updateTabs]);

  const handleForward = useCallback(() => {
    if (!activeTab) return;
    updateTabs((prev) => prev.map((t) => (t.id === activeTab.id ? goForwardTabState(t) : t)));
  }, [activeTab, updateTabs]);

  const handleRefresh = useCallback(() => {
    if (!activeTab) return;
    updateTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, isLoading: true, lastVisitedAt: Date.now() } : t))
    );
  }, [activeTab, updateTabs]);

  const handleFinishLoading = useCallback(
    (tabId: string) => {
      updateTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, isLoading: false } : t)));
    },
    [updateTabs]
  );

  const handleCreateTab = useCallback(
    (isPrivate?: boolean) => {
      const fresh = createBrowserTab({
        url: 'zero://start',
        title: isPrivate ? 'Private Tab' : 'New Tab',
        isPrivate: isPrivate ?? settings.privateBrowsingDefault,
      });
      updateTabs((prev) => {
        const next = [...prev, fresh];
        saveActiveTabId(fresh.id, next);
        return next;
      });
      setActiveTabId(fresh.id);
      setActiveScreen('browser');
    },
    [settings.privateBrowsingDefault, updateTabs]
  );

  const handleSelectTab = useCallback(
    (tabId: string) => {
      triggerHaptic('selection');
      setActiveTabId(tabId);
      saveActiveTabId(tabId, tabs);
      setActiveScreen('browser');
    },
    [tabs]
  );

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        const result = closeTabInList(prev, tabId, activeTabId);
        void persistTabs(result.tabs);
        setActiveTabId(result.nextActiveTabId);
        saveActiveTabId(result.nextActiveTabId, result.tabs);
        return result.tabs;
      });
    },
    [activeTabId]
  );

  const handleCloseAllPrivateTabs = useCallback(() => {
    setTabs((prev) => {
      const result = closeAllPrivateTabsInList(prev, activeTabId);
      void persistTabs(result.tabs);
      setActiveTabId(result.nextActiveTabId);
      saveActiveTabId(result.nextActiveTabId, result.tabs);
      return result.tabs;
    });
  }, [activeTabId]);

  const handleAddShortcut = useCallback((title: string, url: string) => {
    const item: QuickAccessShortcut = {
      id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      url,
      createdAt: Date.now(),
    };
    setShortcuts((prev) => {
      const next = [...prev, item];
      void persistShortcuts(next);
      void saveBackupToTelegramCloud('zero.shortcuts.v1', next);
      return next;
    });
    triggerHaptic('success');
  }, []);

  const handleRemoveShortcut = useCallback((id: string) => {
    setShortcuts((prev) => {
      const next = prev.filter((s) => s.id !== id);
      void persistShortcuts(next);
      void saveBackupToTelegramCloud('zero.shortcuts.v1', next);
      return next;
    });
  }, []);

  const handleAddBookmark = useCallback((title: string, url: string, folder: string) => {
    const bm: BookmarkItem = {
      id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      url,
      folder,
      favicon: getFaviconUrl(url),
      createdAt: Date.now(),
    };
    setBookmarks((prev) => {
      const next = [bm, ...prev];
      void persistBookmarks(next);
      void saveBackupToTelegramCloud('zero.bookmarks.v1', next);
      return next;
    });
    triggerHaptic('success');
  }, []);

  const handleUpdateBookmark = useCallback((id: string, title: string, folder: string) => {
    setBookmarks((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, title, folder } : b));
      void persistBookmarks(next);
      void saveBackupToTelegramCloud('zero.bookmarks.v1', next);
      return next;
    });
    triggerHaptic('success');
  }, []);

  const handleDeleteBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      void persistBookmarks(next);
      void saveBackupToTelegramCloud('zero.bookmarks.v1', next);
      return next;
    });
  }, []);

  const isActiveTabBookmarked = useMemo(() => {
    if (!activeTab) return false;
    return bookmarks.some((b) => b.url === activeTab.url);
  }, [activeTab, bookmarks]);

  const handleToggleActiveBookmark = useCallback(() => {
    if (!activeTab || activeTab.url.startsWith('zero://')) return;
    const existing = bookmarks.find((b) => b.url === activeTab.url);
    if (existing) {
      handleDeleteBookmark(existing.id);
    } else {
      handleAddBookmark(
        activeTab.title || formatHostLabel(activeTab.url),
        activeTab.url,
        'General'
      );
    }
  }, [activeTab, bookmarks, handleAddBookmark, handleDeleteBookmark]);

  const handleDeleteHistoryEntry = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((h) => h.id !== id);
      void persistHistory(next);
      return next;
    });
  }, []);

  const handleClearAllHistory = useCallback(() => {
    setHistory([]);
    void persistHistory([]);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<ZeroSettings>) => {
    setSettings((prev) => {
      const next: ZeroSettings = {
        ...prev,
        ...patch,
        sitePermissions: patch.sitePermissions
          ? { ...prev.sitePermissions, ...patch.sitePermissions }
          : prev.sitePermissions,
        proxyConfig: patch.proxyConfig
          ? { ...prev.proxyConfig, ...patch.proxyConfig }
          : prev.proxyConfig,
      };
      saveSettings(next);
      void saveBackupToTelegramCloud('zero.settings.v1', next);
      return next;
    });
  }, []);

  // Telegram native BackButton: browser history back when present, Tabs/Bookmarks/Settings -> Home, hidden on Home
  useEffect(() => {
    const shouldShow = activeScreen !== 'home';
    const handleTelegramBack = () => {
      triggerHaptic('light');
      if (activeScreen === 'browser' && activeTab && activeTab.backStack.length > 0) {
        handleBack();
        return;
      }
      setActiveScreen('home');
    };
    return bindTelegramBackButton(shouldShow, handleTelegramBack);
  }, [activeScreen, activeTab, handleBack]);

  const backgroundClass =
    settings.appearanceContrast === 'midnight' ? 'bg-[#101216]' : 'bg-[#08090B]';

  return (
    <div
      data-screen={activeScreen}
      className={`relative h-[var(--zero-viewport-height,100dvh)] flex flex-col overflow-hidden ${backgroundClass} text-[#F5F5F5] transition-colors`}
    >
      {/* Persistent Stardust Particle Layer behind all UI */}
      <StardustCanvas />

      {/* Launch Splash Transition */}
      {showSplash && <SplashScreen isInitializing={isInitializing} isExiting={splashExiting} />}

      {/* Offline Status Notification */}
      {!isOnline && (
        <div
          role="status"
          className="fixed top-[calc(0.75rem+var(--zero-safe-top))] left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-[#101216]/95 px-3.5 py-2 text-xs font-medium text-amber-300 shadow-lg"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline Mode · Local workspace active</span>
        </div>
      )}

      {/* Main Content Area (Automatically reserves space above BottomNav and shrinks cleanly with keyboard) */}
      <main
        className={`relative z-10 flex-1 min-h-0 ${
          activeScreen === 'browser'
            ? 'overflow-hidden'
            : 'overflow-y-auto overscroll-y-contain pb-6'
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeScreen}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={activeScreen === 'browser' ? 'h-full w-full' : undefined}
          >
            {activeScreen === 'home' && (
              <HomeView
                settings={settings}
                isOnline={isOnline}
                shortcuts={shortcuts}
                recentHistory={history}
                bookmarks={bookmarks}
                onNavigateUrlOrSearch={handleNavigateUrlOrSearch}
                onChangeSearchEngine={(engine) =>
                  handleUpdateSettings({ defaultSearchEngine: engine })
                }
                onCreatePrivateTab={() => handleCreateTab(true)}
                onAddShortcut={handleAddShortcut}
                onRemoveShortcut={handleRemoveShortcut}
                onOpenSettings={() => setActiveScreen('settings')}
                onOpenBookmarksScreen={() => {
                  setLibraryTab('bookmarks');
                  setActiveScreen('bookmarks');
                }}
                onOpenHistoryScreen={() => {
                  setLibraryTab('history');
                  setActiveScreen('bookmarks');
                }}
              />
            )}

            {activeScreen === 'browser' && activeTab && (
              <BrowserView
                tab={activeTab}
                tabCount={tabs.length}
                settings={settings}
                isOnline={isOnline}
                isBookmarked={isActiveTabBookmarked}
                onNavigateInput={(raw, forceNewTab) =>
                  handleNavigateUrlOrSearch(raw, undefined, forceNewTab)
                }
                onBack={handleBack}
                onForward={handleForward}
                onRefresh={handleRefresh}
                onGoHome={() => setActiveScreen('home')}
                onOpenTabs={() => setActiveScreen('tabs')}
                onToggleBookmark={handleToggleActiveBookmark}
                onFinishLoading={handleFinishLoading}
              />
            )}

            {activeScreen === 'tabs' && (
              <TabsView
                tabs={tabs}
                activeTabId={activeTabId}
                onSelectTab={handleSelectTab}
                onCreateTab={handleCreateTab}
                onCloseTab={handleCloseTab}
                onCloseAllPrivateTabs={handleCloseAllPrivateTabs}
              />
            )}

            {activeScreen === 'bookmarks' && (
              <BookmarksHistoryView
                initialTab={libraryTab}
                bookmarks={bookmarks}
                history={history}
                onOpenUrl={(url) => handleNavigateUrlOrSearch(url)}
                onAddBookmark={handleAddBookmark}
                onUpdateBookmark={handleUpdateBookmark}
                onDeleteBookmark={handleDeleteBookmark}
                onDeleteHistoryEntry={handleDeleteHistoryEntry}
                onClearAllHistory={handleClearAllHistory}
              />
            )}

            {activeScreen === 'settings' && (
              <SettingsView
                settings={settings}
                isOnline={isOnline}
                historyCount={history.length}
                privateTabCount={tabs.filter((t) => t.isPrivate).length}
                onUpdateSettings={handleUpdateSettings}
                onClearHistory={handleClearAllHistory}
                onClearCacheAndSiteData={clearSupportedSiteAndCacheData}
                onCloseAllPrivateTabs={handleCloseAllPrivateTabs}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Fixed Bottom Navigation */}
      <BottomNav
        activeScreen={activeScreen}
        tabCount={tabs.length}
        onSelectScreen={(screen) => {
          if (screen === 'bookmarks') {
            setLibraryTab('bookmarks');
          }
          setActiveScreen(screen);
        }}
      />
    </div>
  );
}
