import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  Clock,
  Edit3,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  BookmarkItem,
  HistoryEntry,
  QuickAccessShortcut,
  SearchEngineId,
  ZeroSettings,
} from '../types/browser';
import {
  INITIAL_REGIONS,
  SEARCH_ENGINES,
  formatHostLabel,
  formatRelativeTime,
  getLocalSearchSuggestions,
  isValidHttpUrl,
} from '../utils/url';
import { triggerHaptic } from '../utils/haptics';
import { ZeroEmblem, ZeroWordmark } from './ZeroLogo';
import { SiteFavicon } from './SiteFavicon';

interface HomeViewProps {
  settings: ZeroSettings;
  isOnline: boolean;
  shortcuts: QuickAccessShortcut[];
  recentHistory: HistoryEntry[];
  bookmarks: BookmarkItem[];
  onNavigateUrlOrSearch: (rawInput: string, engine: SearchEngineId) => void;
  onChangeSearchEngine: (engine: SearchEngineId) => void;
  onCreatePrivateTab: () => void;
  onAddShortcut: (title: string, url: string) => void;
  onRemoveShortcut: (id: string) => void;
  onOpenSettings: () => void;
  onOpenBookmarksScreen: () => void;
  onOpenHistoryScreen: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  settings,
  isOnline,
  shortcuts,
  recentHistory,
  bookmarks,
  onNavigateUrlOrSearch,
  onChangeSearchEngine,
  onCreatePrivateTab,
  onAddShortcut,
  onRemoveShortcut,
  onOpenSettings,
  onOpenBookmarksScreen,
  onOpenHistoryScreen,
}) => {
  const [query, setQuery] = useState('');
  const [activeEngine, setActiveEngine] = useState<SearchEngineId>(settings.defaultSearchEngine);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const [editingShortcuts, setEditingShortcuts] = useState(false);
  const [showAddShortcut, setShowAddShortcut] = useState(false);
  const [newShortcutTitle, setNewShortcutTitle] = useState('');
  const [newShortcutUrl, setNewShortcutUrl] = useState('');
  const [shortcutError, setShortcutError] = useState('');

  const searchContainerRef = useRef<HTMLFormElement | null>(null);

  React.useEffect(() => {
    setActiveEngine(settings.defaultSearchEngine);
  }, [settings.defaultSearchEngine]);

  const selectedRegionObj = INITIAL_REGIONS.find((r) => r.code === settings.selectedRegion);

  const localSuggestions = useMemo(
    () => getLocalSearchSuggestions(query, shortcuts, bookmarks, recentHistory, 5),
    [query, shortcuts, bookmarks, recentHistory]
  );

  const showSuggestions = isSearchFocused && query.trim().length > 0 && localSuggestions.length > 0;

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isSubmitting) return;
    triggerHaptic('medium');
    setIsSubmitting(true);
    setIsSearchFocused(false);
    window.setTimeout(() => {
      setIsSubmitting(false);
      onNavigateUrlOrSearch(trimmed, activeEngine);
    }, 90);
  };

  const handleAddShortcutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newShortcutTitle.trim();
    const { valid, normalized } = isValidHttpUrl(newShortcutUrl);
    if (!title) {
      triggerHaptic('error');
      setShortcutError('Enter a shortcut name.');
      return;
    }
    if (!valid) {
      triggerHaptic('error');
      setShortcutError('Enter a valid website address (e.g., github.com).');
      return;
    }
    triggerHaptic('success');
    onAddShortcut(title, normalized);
    setNewShortcutTitle('');
    setNewShortcutUrl('');
    setShortcutError('');
    setShowAddShortcut(false);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-safe">
      {/* Top Bar: Brand, Honest Connection Status, Settings Shortcut */}
      <header className="flex items-center justify-between gap-4 py-4">
        <div className="flex items-center gap-2.5 shrink-0">
          <ZeroEmblem size={28} variant="compact" />
          <ZeroWordmark size="sm" />
        </div>

        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            className="flex items-center gap-1.5 text-xs text-[#858991] truncate"
            title={
              isOnline
                ? `Direct connection · ${selectedRegionObj?.name ?? settings.selectedRegion} proxy unconfigured`
                : 'Device is offline'
            }
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-[#D6A85C] shrink-0" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            )}
            <span className="truncate whitespace-nowrap sm:hidden">
              {isOnline ? 'Direct' : 'Offline'}
            </span>
            <span className="truncate whitespace-nowrap hidden sm:inline">
              {isOnline ? 'Direct Connection' : 'Offline'}
            </span>
          </div>

          <button
            type="button"
            aria-label="Open settings"
            onClick={() => {
              triggerHaptic('light');
              onOpenSettings();
            }}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/[0.08] bg-[#101216] text-[#F5F5F5] hover:border-[#D6A85C]/40 hover:text-[#D6A85C] transition-colors shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Welcome & Prominent Browser Search / Address Experience */}
      <section aria-labelledby="home-welcome-heading" className="mt-3 sm:mt-7 lg:mt-9">
        <div className="max-w-2xl mx-auto text-center">
          <h1
            id="home-welcome-heading"
            className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#F5F5F5] text-balance"
          >
            Welcome to ZERO.
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#858991]">
            Browse Beyond Limits.
          </p>
        </div>

        <form
          ref={searchContainerRef}
          onSubmit={handleSubmitSearch}
          className="relative mt-5 max-w-2xl mx-auto"
          role="search"
          aria-label="Search the web or enter website URL"
        >
          <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
            <label
              htmlFor="home-search-input"
              className="text-xs sm:text-sm font-medium text-[#F5F5F5]"
            >
              Search or enter an address
            </label>

            {/* Clean Search Engine Selector */}
            <div className="relative flex items-center shrink-0">
              <label htmlFor="home-search-engine" className="sr-only">
                Search engine
              </label>
              <select
                id="home-search-engine"
                value={activeEngine}
                onChange={(e) => {
                  const next = e.target.value as SearchEngineId;
                  triggerHaptic('selection');
                  setActiveEngine(next);
                  onChangeSearchEngine(next);
                }}
                className="appearance-none min-h-[34px] rounded-lg bg-[#15181D] border border-white/[0.08] pl-2.5 pr-7 text-xs font-medium text-[#F0D5A0] focus:outline-none focus:ring-2 focus:ring-[#D6A85C]/50 cursor-pointer"
              >
                {Object.values(SEARCH_ENGINES).map((engine) => (
                  <option key={engine.id} value={engine.id} className="bg-[#101216] text-[#F5F5F5]">
                    {engine.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 w-3.5 h-3.5 text-[#858991]"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Dominant Search / Address Bar */}
          <div className="flex items-center gap-2 rounded-2xl border border-white/[0.12] bg-[#101216]/95 p-1.5 sm:p-2 transition-colors focus-within:border-[#D6A85C]/70 focus-within:bg-[#15181D]/95">
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#D6A85C] ml-2.5 shrink-0" aria-hidden="true" />
            <input
              id="home-search-input"
              type="text"
              inputMode="url"
              enterKeyHint="go"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={query}
              onFocus={() => {
                setIsSearchFocused(true);
                window.setTimeout(() => {
                  searchContainerRef.current?.scrollIntoView({
                    block: 'center',
                    behavior: 'smooth',
                  });
                }, 140);
              }}
              onBlur={() => {
                window.setTimeout(() => setIsSearchFocused(false), 150);
              }}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the web or enter a website address…"
              className="flex-1 min-w-0 min-h-[48px] bg-transparent px-1 text-sm sm:text-base text-[#F5F5F5] placeholder:text-[#858991] focus:outline-none"
            />
            {query.length > 0 && (
              <button
                type="button"
                aria-label="Clear search input"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setQuery('');
                }}
                className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-xl text-[#858991] hover:text-[#F5F5F5] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={!query.trim() || isSubmitting}
              aria-label="Go to destination"
              className="min-h-[46px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] font-semibold text-sm flex items-center justify-center gap-1.5 hover:bg-[#F0D5A0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 whitespace-nowrap"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Go</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          {/* Lightweight Local Suggestions (History, Bookmarks & Shortcuts only) */}
          {showSuggestions && (
            <ul
              aria-label="Local suggestions"
              className="mt-1.5 rounded-2xl border border-white/[0.1] bg-[#101216] divide-y divide-white/[0.06] shadow-xl overflow-hidden"
            >
              {localSuggestions.map((item) => (
                <li key={`${item.source}-${item.id}`}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      triggerHaptic('light');
                      setQuery('');
                      setIsSearchFocused(false);
                      onNavigateUrlOrSearch(item.url, activeEngine);
                    }}
                    className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SiteFavicon url={item.url} title={item.title} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F5F5F5]">{item.title}</p>
                        <p className="truncate text-xs text-[#858991] font-mono-tabular">
                          {formatHostLabel(item.url)}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] uppercase tracking-wider text-[#858991] shrink-0">
                      {item.source}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#858991]">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onCreatePrivateTab();
              }}
              className="inline-flex items-center gap-1.5 text-[#F0D5A0] hover:text-[#D6A85C] transition-colors"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>New Private Tab</span>
            </button>
            <span aria-hidden="true">·</span>
            <span>
              Routing: {settings.connectionMode === 'direct' ? 'Direct' : `${selectedRegionObj?.name ?? settings.selectedRegion} (Unconfigured)`}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigateUrlOrSearch('zero://engine', activeEngine)}
              className="text-[#D6A85C] hover:text-[#F0D5A0] underline-offset-4 hover:underline"
            >
              Engine Status
            </button>
          </div>
        </form>
      </section>

      {/* Quick Access Shortcuts */}
      {settings.showQuickAccessOnHome && (
        <section aria-labelledby="quick-access-heading" className="mt-8 sm:mt-10">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h2 id="quick-access-heading" className="font-display text-base font-semibold text-[#F5F5F5]">
              Quick Access
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddShortcut((prev) => !prev);
                  setShortcutError('');
                }}
                className="min-h-[40px] px-3 rounded-xl border border-white/[0.08] bg-[#101216] text-xs font-medium text-[#F5F5F5] hover:border-[#D6A85C]/40 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#D6A85C]" />
                <span>Add</span>
              </button>
              <button
                type="button"
                aria-pressed={editingShortcuts}
                onClick={() => setEditingShortcuts((prev) => !prev)}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  editingShortcuts
                    ? 'border-[#D6A85C] bg-[#D6A85C]/15 text-[#F0D5A0]'
                    : 'border-white/[0.08] bg-[#101216] text-[#858991] hover:text-[#F5F5F5]'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{editingShortcuts ? 'Done' : 'Edit'}</span>
              </button>
            </div>
          </div>

          {showAddShortcut && (
            <form
              onSubmit={handleAddShortcutSubmit}
              className="mb-4 rounded-2xl border border-white/[0.08] bg-[#101216] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="shortcut-name" className="block text-xs text-[#858991] mb-1">
                    Shortcut Name
                  </label>
                  <input
                    id="shortcut-name"
                    type="text"
                    value={newShortcutTitle}
                    onChange={(e) => setNewShortcutTitle(e.target.value)}
                    placeholder="e.g. GitHub"
                    className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#15181D] px-3 text-sm text-[#F5F5F5] placeholder:text-[#858991] focus:outline-none focus:border-[#D6A85C]"
                  />
                </div>
                <div>
                  <label htmlFor="shortcut-url" className="block text-xs text-[#858991] mb-1">
                    Website URL
                  </label>
                  <input
                    id="shortcut-url"
                    type="text"
                    inputMode="url"
                    value={newShortcutUrl}
                    onChange={(e) => setNewShortcutUrl(e.target.value)}
                    placeholder="e.g. github.com"
                    className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#15181D] px-3 text-sm text-[#F5F5F5] placeholder:text-[#858991] focus:outline-none focus:border-[#D6A85C]"
                  />
                </div>
              </div>
              {shortcutError && (
                <p role="alert" className="text-xs text-amber-400">
                  {shortcutError}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddShortcut(false);
                    setShortcutError('');
                  }}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-medium text-[#858991] hover:text-[#F5F5F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs font-semibold hover:bg-[#F0D5A0]"
                >
                  Save Shortcut
                </button>
              </div>
            </form>
          )}

          {shortcuts.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#101216]/80 p-6 text-center text-sm text-[#858991]">
              No Quick Access shortcuts yet. Tap Add to pin your favorite destinations.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 sm:gap-3">
              {shortcuts.map((item) => (
                <div key={item.id} className="relative group">
                  <button
                    type="button"
                    onClick={() => {
                      if (editingShortcuts) return;
                      triggerHaptic('light');
                      onNavigateUrlOrSearch(item.url, activeEngine);
                    }}
                    className="w-full h-[90px] flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#101216]/90 p-3 hover:border-[#D6A85C]/45 hover:bg-[#15181D] transition-colors text-center"
                  >
                    <SiteFavicon url={item.url} title={item.title} iconKey={item.iconKey} size="md" />
                    <span className="w-full truncate text-xs font-medium text-[#F5F5F5]">
                      {item.title}
                    </span>
                  </button>

                  {editingShortcuts && (
                    <button
                      type="button"
                      aria-label={`Remove shortcut ${item.title}`}
                      onClick={() => {
                        triggerHaptic('light');
                        onRemoveShortcut(item.id);
                      }}
                      className="absolute -top-2 -right-2 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-full bg-[#15181D] border border-white/[0.16] text-[#F5F5F5] hover:bg-red-950 hover:border-red-500/60 shadow-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Two-Column Split on Desktop: Recent Activity + Saved Bookmarks */}
      {(settings.showRecentActivityOnHome || settings.showBookmarksOnHome) && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {settings.showRecentActivityOnHome && (
            <section
              aria-labelledby="recent-activity-heading"
              className="rounded-2xl border border-white/[0.08] bg-[#101216]/90 p-4 sm:p-5 flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#D6A85C]" aria-hidden="true" />
                  <h2 id="recent-activity-heading" className="font-display text-base font-semibold text-[#F5F5F5]">
                    Recent Activity
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onOpenHistoryScreen}
                  className="min-h-[36px] px-2 text-xs font-medium text-[#D6A85C] hover:text-[#F0D5A0] whitespace-nowrap"
                >
                  View History
                </button>
              </div>

              {recentHistory.length === 0 ? (
                <div className="py-5 flex flex-col items-center justify-center text-center gap-1.5">
                  <Clock className="w-5 h-5 text-[#858991]/70" aria-hidden="true" />
                  <p className="text-sm text-[#858991]">
                    Websites you visit and searches you run will appear here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {recentHistory.slice(0, 4).map((entry) => (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => onNavigateUrlOrSearch(entry.url, activeEngine)}
                        className="w-full min-h-[52px] py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] rounded-xl px-2 -mx-2 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SiteFavicon url={entry.url} title={entry.title} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#F5F5F5]">
                              {entry.title}
                            </p>
                            <p className="truncate text-xs text-[#858991]">
                              {formatHostLabel(entry.url)}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono-tabular text-xs text-[#858991] shrink-0">
                          {formatRelativeTime(entry.visitedAt)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {settings.showBookmarksOnHome && (
            <section
              aria-labelledby="home-bookmarks-heading"
              className="rounded-2xl border border-white/[0.08] bg-[#101216]/90 p-4 sm:p-5 flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#D6A85C]" aria-hidden="true" />
                  <h2 id="home-bookmarks-heading" className="font-display text-base font-semibold text-[#F5F5F5]">
                    Bookmarks
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onOpenBookmarksScreen}
                  className="min-h-[36px] px-2 text-xs font-medium text-[#D6A85C] hover:text-[#F0D5A0] whitespace-nowrap"
                >
                  Manage All
                </button>
              </div>

              {bookmarks.length === 0 ? (
                <div className="py-5 flex flex-col items-center justify-center text-center gap-1.5">
                  <Bookmark className="w-5 h-5 text-[#858991]/70" aria-hidden="true" />
                  <p className="text-sm text-[#858991]">
                    Save websites from the browser bar or Bookmarks manager.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {bookmarks.slice(0, 4).map((bm) => (
                    <li key={bm.id}>
                      <button
                        type="button"
                        onClick={() => onNavigateUrlOrSearch(bm.url, activeEngine)}
                        className="w-full min-h-[52px] py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] rounded-xl px-2 -mx-2 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SiteFavicon url={bm.url} title={bm.title} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#F5F5F5]">
                              {bm.title}
                            </p>
                            <p className="truncate text-xs text-[#858991]">
                              {bm.folder} · {formatHostLabel(bm.url)}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#858991] shrink-0" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}

      {/* Honest Shield & Architecture Summary Strip */}
      <section className="mt-6 rounded-2xl border border-white/[0.08] bg-[#101216]/85 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#D6A85C]/12 border border-[#D6A85C]/25 flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4 text-[#D6A85C]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium text-[#F5F5F5]">
              ZERO Engine &amp; Shield Foundation
            </p>
            <p className="text-xs text-[#858991]">
              Web foundation active · Request-level blocking &amp; regional proxy tunnel require backend or native engine
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateUrlOrSearch('zero://privacy', activeEngine)}
          className="min-h-[44px] px-4 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#F5F5F5] hover:border-[#D6A85C]/50 transition-colors whitespace-nowrap shrink-0"
        >
          Inspect Architecture
        </button>
      </section>
    </div>
  );
};
