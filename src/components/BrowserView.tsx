import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  EyeOff,
  Globe,
  Home,
  Layers,
  Lock,
  Monitor,
  RefreshCw,
  Shield,
  Smartphone,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { BrowserTab, SearchEngineId, ZeroSettings } from '../types/browser';
import { INITIAL_REGIONS, SEARCH_ENGINES } from '../utils/url';
import { buildWKWebViewConfig, getActiveShieldCount, webBrowserEngine } from '../engine/browserEngine';
import { triggerHaptic } from '../utils/haptics';
import { InternalViewport } from './InternalViewport';

interface BrowserViewProps {
  tab: BrowserTab;
  tabCount: number;
  settings: ZeroSettings;
  isOnline: boolean;
  isBookmarked: boolean;
  onNavigateInput: (rawInput: string, forceNewTab?: boolean) => void;
  onBack: () => void;
  onForward: () => void;
  onRefresh: () => void;
  onGoHome: () => void;
  onOpenTabs: () => void;
  onToggleBookmark: () => void;
  onFinishLoading: (tabId: string) => void;
}

export const BrowserView: React.FC<BrowserViewProps> = ({
  tab,
  tabCount,
  settings,
  isOnline,
  isBookmarked,
  onNavigateInput,
  onBack,
  onForward,
  onRefresh,
  onGoHome,
  onOpenTabs,
  onToggleBookmark,
  onFinishLoading,
}) => {
  const [addressDraft, setAddressDraft] = useState(
    tab.url === 'zero://start' ? '' : tab.url
  );
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [confirmPrivateBookmark, setConfirmPrivateBookmark] = useState(false);
  const lastNavSubmitRef = useRef<{ value: string; at: number } | null>(null);
  const addressInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setAddressDraft(tab.url === 'zero://start' ? '' : tab.url);
    setConfirmPrivateBookmark(false);
  }, [tab.id, tab.url]);

  const handleSubmitAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addressDraft.trim();
    if (!trimmed) return;

    const now = Date.now();
    if (
      lastNavSubmitRef.current &&
      lastNavSubmitRef.current.value === trimmed &&
      now - lastNavSubmitRef.current.at < 350
    ) {
      return;
    }
    lastNavSubmitRef.current = { value: trimmed, at: now };

    triggerHaptic('medium');
    setIsEditingAddress(false);
    addressInputRef.current?.blur();
    onNavigateInput(trimmed, false);
  };

  const handleTriggerRefresh = () => {
    triggerHaptic('light');
    setRefreshNonce((n) => n + 1);
    onRefresh();
  };

  const handleBookmarkClick = () => {
    if (tab.isPrivate && !isBookmarked) {
      triggerHaptic('light');
      setConfirmPrivateBookmark(true);
      return;
    }
    triggerHaptic('light');
    onToggleBookmark();
  };

  const isInternal = tab.url.startsWith('zero://');
  const isHttps = tab.url.startsWith('https://');
  const shieldCount = getActiveShieldCount(settings);
  const selectedRegionObj = INITIAL_REGIONS.find((r) => r.code === settings.selectedRegion);
  const searchEngineName = SEARCH_ENGINES[settings.defaultSearchEngine as SearchEngineId].name;
  const wkConfig = buildWKWebViewConfig(settings);

  return (
    <div className="flex flex-col w-full h-full pt-safe overflow-hidden">
      {/* Top Browser Toolbar (Full Width, Compact) */}
      <header
        className={`w-full shrink-0 border-b backdrop-blur-md transition-colors ${
          tab.isPrivate
            ? 'border-[#D6A85C]/30 bg-[#0B0C10]/95'
            : 'border-white/[0.08] bg-[#08090B]/95'
        }`}
      >
        <div className="w-full px-2.5 sm:px-4 py-1.5 flex items-center gap-1.5 sm:gap-2">
          {/* Desktop/Tablet Inline Navigation Cluster */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              aria-label="Go back"
              disabled={tab.backStack.length === 0}
              onClick={() => {
                triggerHaptic('light');
                onBack();
              }}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#F5F5F5] hover:bg-white/[0.06] disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Go forward"
              disabled={tab.forwardStack.length === 0}
              onClick={() => {
                triggerHaptic('light');
                onForward();
              }}
              className="min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#F5F5F5] hover:bg-white/[0.06] disabled:opacity-30 disabled:pointer-events-none transition-colors flex"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Refresh page"
              onClick={handleTriggerRefresh}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#F5F5F5] hover:bg-white/[0.06] transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${tab.isLoading ? 'animate-spin text-[#D6A85C]' : ''}`} />
            </button>
            <button
              type="button"
              aria-label="Go to ZERO Home"
              onClick={() => {
                triggerHaptic('light');
                onGoHome();
              }}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#F5F5F5] hover:bg-white/[0.06] transition-colors"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>

          {/* Omnibox Address Bar */}
          <form onSubmit={handleSubmitAddress} className="flex-1 min-w-0">
            <div
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 min-h-[42px] focus-within:border-[#D6A85C]/70 transition-colors ${
                tab.isPrivate
                  ? 'border-[#D6A85C]/30 bg-[#15181D]'
                  : 'border-white/[0.1] bg-[#15181D]'
              }`}
            >
              {tab.isPrivate ? (
                <EyeOff className="w-3.5 h-3.5 text-[#D6A85C] shrink-0" aria-label="Private browsing active" />
              ) : isInternal ? (
                <Shield className="w-3.5 h-3.5 text-[#D6A85C] shrink-0" aria-hidden="true" />
              ) : isHttps ? (
                <Lock className="w-3.5 h-3.5 text-[#D6A85C] shrink-0" aria-hidden="true" />
              ) : (
                <Globe className="w-3.5 h-3.5 text-[#858991] shrink-0" aria-hidden="true" />
              )}

              <label htmlFor="browser-address-input" className="sr-only">
                Address or search bar
              </label>
              <input
                ref={addressInputRef}
                id="browser-address-input"
                type="text"
                inputMode="url"
                enterKeyHint="go"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                value={isEditingAddress ? addressDraft : tab.url === 'zero://start' ? '' : addressDraft}
                onFocus={(e) => {
                  setIsEditingAddress(true);
                  const input = e.currentTarget;
                  window.setTimeout(() => {
                    if (document.activeElement === input) {
                      input.select();
                    }
                  }, 30);
                }}
                onBlur={() => setIsEditingAddress(false)}
                onChange={(e) => setAddressDraft(e.target.value)}
                placeholder={
                  tab.isPrivate
                    ? `Private · Search ${searchEngineName} or enter URL`
                    : `Search ${searchEngineName} or enter URL`
                }
                className="flex-1 min-w-0 truncate bg-transparent text-xs sm:text-sm text-[#F5F5F5] placeholder:text-[#858991] focus:outline-none font-mono-tabular"
              />

              {addressDraft.length > 0 && isEditingAddress && (
                <button
                  type="button"
                  aria-label="Clear address bar"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setAddressDraft('');
                  }}
                  className="p-1.5 text-[#858991] hover:text-[#F5F5F5] shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </form>

          {/* Right Actions: Bookmark & Tab Switcher */}
          <div className="flex items-center gap-1 shrink-0">
            {!isInternal && (
              <button
                type="button"
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
                onClick={handleBookmarkClick}
                className={`min-h-[42px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors ${
                  isBookmarked
                    ? 'text-[#D6A85C] bg-[#D6A85C]/12'
                    : 'text-[#858991] hover:text-[#F5F5F5] hover:bg-white/[0.06]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-[#D6A85C]' : ''}`} />
              </button>
            )}

            <button
              type="button"
              aria-label={`Switch tabs (${tabCount} open)`}
              onClick={() => {
                triggerHaptic('light');
                onOpenTabs();
              }}
              className="min-h-[42px] px-2.5 flex items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-[#101216] text-[#F5F5F5] hover:border-[#D6A85C]/50 transition-colors shrink-0"
            >
              <Layers className="w-3.5 h-3.5 text-[#D6A85C]" />
              <span className="font-mono-tabular text-xs font-semibold">{tabCount}</span>
            </button>
          </div>
        </div>

        {/* Loading Progress Hairline */}
        <div className="h-[2px] w-full bg-transparent overflow-hidden" aria-hidden="true">
          {tab.isLoading && (
            <div className="h-full w-4/5 bg-gradient-to-r from-[#D6A85C]/40 via-[#F0D5A0] to-[#D6A85C] animate-pulse transition-all duration-300" />
          )}
        </div>
      </header>

      {/* Mobile Browser Controls Bar (Back, Forward, Refresh, Home) */}
      <div className="sm:hidden shrink-0 border-b border-white/[0.08] bg-[#101216]/95 px-2.5 py-0.5 flex items-center justify-around">
        <button
          type="button"
          aria-label="Go back"
          disabled={tab.backStack.length === 0}
          onClick={() => {
            triggerHaptic('light');
            onBack();
          }}
          className="min-h-[42px] min-w-[44px] flex items-center justify-center rounded-lg text-[#F5F5F5] hover:bg-white/[0.06] disabled:opacity-30 disabled:pointer-events-none"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Go forward"
          disabled={tab.forwardStack.length === 0}
          onClick={() => {
            triggerHaptic('light');
            onForward();
          }}
          className="min-h-[42px] min-w-[44px] flex items-center justify-center rounded-lg text-[#F5F5F5] hover:bg-white/[0.06] disabled:opacity-30 disabled:pointer-events-none"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Refresh page"
          onClick={handleTriggerRefresh}
          className="min-h-[42px] min-w-[44px] flex items-center justify-center rounded-lg text-[#F5F5F5] hover:bg-white/[0.06]"
        >
          <RefreshCw className={`w-4 h-4 ${tab.isLoading ? 'animate-spin text-[#D6A85C]' : ''}`} />
        </button>
        <button
          type="button"
          aria-label="Go to ZERO Home"
          onClick={() => {
            triggerHaptic('light');
            onGoHome();
          }}
          className="min-h-[42px] min-w-[44px] flex items-center justify-center rounded-lg text-[#F5F5F5] hover:bg-white/[0.06]"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>

      {/* Slim Edge-to-Edge Connection & Engine Strip */}
      <div
        className={`w-full shrink-0 px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs ${
          tab.isPrivate
            ? 'border-[#D6A85C]/25 bg-[#101216] text-[#F0D5A0]'
            : 'border-white/[0.08] bg-[#08090B] text-[#858991]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {tab.isPrivate ? (
            <span className="inline-flex items-center gap-1.5 text-[#F0D5A0] font-medium">
              <EyeOff className="w-3 h-3 text-[#D6A85C] shrink-0" aria-hidden="true" />
              <span>Private Tab · Local history &amp; session excluded</span>
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 text-[#F5F5F5]">
                {isOnline ? (
                  <Wifi className="w-3 h-3 text-[#D6A85C]" />
                ) : (
                  <WifiOff className="w-3 h-3 text-amber-400" />
                )}
                <span>{isOnline ? 'Direct Connection' : 'Offline'}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">
                {settings.connectionMode === 'direct'
                  ? 'No Proxy Tunnel'
                  : `${selectedRegionObj?.name ?? settings.selectedRegion} (Unconfigured)`}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[#858991] shrink-0">
          {settings.viewportModePreference === 'desktop' ? (
            <Monitor className="w-3 h-3 text-[#858991]" aria-hidden="true" />
          ) : (
            <Smartphone className="w-3 h-3 text-[#858991]" aria-hidden="true" />
          )}
          <span>{settings.viewportModePreference === 'desktop' ? 'Desktop Target' : 'Mobile Target'}</span>
        </div>
      </div>

      {/* Explicit Confirmation Strip Before Saving a Private Tab to Permanent Bookmarks */}
      {confirmPrivateBookmark && tab.isPrivate && !isBookmarked && (
        <div
          role="dialog"
          aria-label="Confirm permanent bookmark from private tab"
          className="w-full shrink-0 px-3 py-2 border-b border-[#D6A85C]/30 bg-[#15181D] flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span className="text-[#F0D5A0]">
            Private tab: save this page to permanent bookmarks?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('success');
                setConfirmPrivateBookmark(false);
                onToggleBookmark();
              }}
              className="min-h-[34px] px-3 rounded-lg bg-[#D6A85C] text-[#08090B] font-semibold hover:bg-[#F0D5A0]"
            >
              Save Permanently
            </button>
            <button
              type="button"
              onClick={() => setConfirmPrivateBookmark(false)}
              className="min-h-[34px] px-3 rounded-lg border border-white/[0.1] text-[#858991] hover:text-[#F5F5F5]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Full-Viewport Content Area (100% Width & Remaining Height Between Toolbar & Bottom Nav) */}
      <div className="flex-1 w-full min-h-0 flex flex-col overflow-hidden">
        {tab.url === 'zero://start' && (
          <div className="flex-1 w-full overflow-y-auto flex flex-col items-center justify-center px-5 py-8 text-center bg-[#08090B]/90">
            <div className="max-w-md w-full">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#F5F5F5]">
                Ready for Destination
              </h2>
              <p className="mt-2 text-sm text-[#858991]">
                Enter a website URL or search query in the address bar above, or return to the ZERO Home hub.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onGoHome}
                  className="min-h-[44px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-sm font-semibold hover:bg-[#F0D5A0] transition-colors"
                >
                  Open ZERO Home
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateInput('zero://engine', false)}
                  className="min-h-[44px] px-4 rounded-xl border border-white/[0.08] bg-[#15181D] text-sm font-medium text-[#F5F5F5] hover:border-[#D6A85C]/40 transition-colors"
                >
                  Engine Specs
                </button>
              </div>
            </div>
          </div>
        )}

        {(tab.url === 'zero://engine' || tab.url === 'zero://privacy') && (
          <div className="flex-1 w-full overflow-y-auto bg-[#08090B]/92 px-4 sm:px-6 py-5">
            <div className="mx-auto max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#F5F5F5]">
                  Engine Integration Architecture
                </h2>
                <p className="text-sm text-[#858991]">
                  ZERO decouples tab management, omnibox resolution, and history from the rendering engine. Temporary web preview uses iframe sandboxing, while full native browsing targets Apple WKWebView.
                </p>
                <dl className="divide-y divide-white/[0.06] text-xs sm:text-sm border-t border-white/[0.08]">
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#858991]">Current Runtime</dt>
                    <dd className="font-mono-tabular text-[#F5F5F5]">
                      {webBrowserEngine.capabilities.runtime} ({webBrowserEngine.capabilities.hostEnvironment})
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#858991]">Temporary Web Preview</dt>
                    <dd className="text-[#F5F5F5]">Iframe for embeddable origins</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#858991]">Native Target Bridge</dt>
                    <dd className="font-mono-tabular text-[#D6A85C]">AppleWKWebView (Phase 2)</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#858991]">Remote Chromium Adapter</dt>
                    <dd className="text-[#858991]">RemoteBrowserEngine (Unconfigured)</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#858991]">WKWebView Cookies &amp; Auth</dt>
                    <dd className="text-[#858991]">Policy: {wkConfig.cookiePolicy} (Pending Native)</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className="text-[#858991]">JS Execution &amp; Downloads</dt>
                    <dd className="text-[#858991]">Configured in native bridge contract</dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#F5F5F5]">
                  Configured Shield Preferences
                </h2>
                <p className="text-sm text-[#858991]">
                  {shieldCount} of 4 protection rules enabled in local preferences. Request-level content blocking activates under WKWebView.
                </p>
                <ul className="divide-y divide-white/[0.06] text-sm border-t border-white/[0.08]">
                  <li className="flex items-center justify-between py-2.5">
                    <span className="text-[#F5F5F5]">Advertisement Blocking</span>
                    <span className="text-xs text-[#858991]">
                      {settings.adBlockingEnabled ? 'Enabled (Native Target)' : 'Off'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between py-2.5">
                    <span className="text-[#F5F5F5]">Pop-up Protection</span>
                    <span className="text-xs text-[#858991]">
                      {settings.popupProtectionEnabled ? 'Enabled (Native Target)' : 'Off'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between py-2.5">
                    <span className="text-[#F5F5F5]">Tracker Protection</span>
                    <span className="text-xs text-[#858991]">
                      {settings.trackerProtectionEnabled ? 'Enabled (Native Target)' : 'Off'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between py-2.5">
                    <span className="text-[#F5F5F5]">Malicious Redirect Protection</span>
                    <span className="text-xs text-[#858991]">
                      {settings.redirectProtectionEnabled ? 'Enabled (Native Target)' : 'Off'}
                    </span>
                  </li>
                </ul>
              </section>
            </div>
          </div>
        )}

        {!isInternal && (
          <InternalViewport
            tab={tab}
            refreshNonce={refreshNonce}
            openLinksInNewTab={settings.openLinksInNewTab}
            onLoadComplete={onFinishLoading}
            onNavigateUrl={(url, forceNewTab) => onNavigateInput(url, forceNewTab)}
            onRefresh={handleTriggerRefresh}
            onGoBack={onBack}
            onGoHome={onGoHome}
          />
        )}
      </div>
    </div>
  );
};
