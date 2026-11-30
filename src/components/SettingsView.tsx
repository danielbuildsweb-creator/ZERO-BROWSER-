import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  EyeOff,
  FileText,
  Globe,
  Lock,
  Network,
  Shield,
  ShieldCheck,
  Sliders,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  ConnectionMode,
  ProxyProtocol,
  RegionCode,
  SearchEngineId,
  ZeroSettings,
} from '../types/browser';
import { ClearSiteDataResult } from '../storage/zeroDb';
import { INITIAL_REGIONS, SEARCH_ENGINES } from '../utils/url';
import { triggerHaptic } from '../utils/haptics';
import { PWAInstallControl } from './PWAInstallControl';

interface SettingsViewProps {
  settings: ZeroSettings;
  isOnline: boolean;
  historyCount: number;
  privateTabCount: number;
  onUpdateSettings: (patch: Partial<ZeroSettings>) => void;
  onClearHistory: () => void;
  onClearCacheAndSiteData: () => Promise<ClearSiteDataResult>;
  onCloseAllPrivateTabs: () => void;
}

const SwitchRow: React.FC<{
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ id, label, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-medium text-[#F5F5F5] cursor-pointer">
        {label}
      </label>
      {description && <p className="text-xs text-[#858991] mt-0.5">{description}</p>}
    </div>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        triggerHaptic('light');
        onChange(!checked);
      }}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85C] ${
        checked
          ? 'bg-[#D6A85C] border-[#D6A85C]'
          : 'bg-[#15181D] border-white/[0.14]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
          checked ? 'translate-x-6 bg-[#08090B]' : 'translate-x-1 bg-[#858991]'
        }`}
      />
    </button>
  </div>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  isOnline,
  historyCount,
  privateTabCount,
  onUpdateSettings,
  onClearHistory,
  onClearCacheAndSiteData,
  onCloseAllPrivateTabs,
}) => {
  const [proxyHost, setProxyHost] = useState(settings.proxyConfig.host);
  const [proxyPort, setProxyPort] = useState(settings.proxyConfig.port);
  const [proxyProtocol, setProxyProtocol] = useState<ProxyProtocol>(settings.proxyConfig.protocol);
  const [proxyRequiresAuth, setProxyRequiresAuth] = useState(settings.proxyConfig.requiresAuth);
  const [proxyUsername, setProxyUsername] = useState(settings.proxyConfig.username);
  const [proxySavedNotice, setProxySavedNotice] = useState(false);
  const [proxyFormError, setProxyFormError] = useState('');
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [clearingCacheData, setClearingCacheData] = useState(false);
  const [clearCacheStatus, setClearCacheStatus] = useState<string | null>(null);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);

  const selectedRegion = INITIAL_REGIONS.find((r) => r.code === settings.selectedRegion);

  const handleClearCacheAndSiteDataClick = async () => {
    setClearingCacheData(true);
    triggerHaptic('medium');
    try {
      const res = await onClearCacheAndSiteData();
      setClearCacheStatus(
        `Cleared ${res.clearedCachesCount} runtime ${res.clearedCachesCount === 1 ? 'cache' : 'caches'} and ${res.clearedSameOriginCookies} same-origin ${res.clearedSameOriginCookies === 1 ? 'cookie' : 'cookies'}. Cross-origin WebView cookies remain managed by your browser/Telegram host.`
      );
    } finally {
      setClearingCacheData(false);
    }
  };

  const handleSaveProxyConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const host = proxyHost.trim();
    const portNum = Number(proxyPort.trim());
    if (host && (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535)) {
      setProxyFormError('Port must be a number between 1 and 65535.');
      return;
    }
    setProxyFormError('');
    triggerHaptic('medium');
    onUpdateSettings({
      proxyConfig: {
        host,
        port: proxyPort.trim() || '8080',
        protocol: proxyProtocol,
        requiresAuth: proxyRequiresAuth,
        username: proxyUsername.trim(),
        updatedAt: Date.now(),
      },
    });
    setProxySavedNotice(true);
    window.setTimeout(() => setProxySavedNotice(false), 2200);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-safe">
      <header className="py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#F5F5F5]">
            Settings &amp; Routing
          </h1>
          <p className="text-xs text-[#858991] mt-0.5">
            Preferences, shield architecture, and regional proxy configuration
          </p>
        </div>
        <PWAInstallControl compact />
      </header>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Column 1: General, Privacy & Browser */}
        <div className="space-y-6">
          {/* General */}
          <section
            aria-labelledby="settings-general-heading"
            className="rounded-2xl border border-white/[0.08] bg-[#101216]/95 p-5"
          >
            <div className="flex items-center gap-2 mb-3">
              <Sliders className="w-4 h-4 text-[#D6A85C]" aria-hidden="true" />
              <h2 id="settings-general-heading" className="font-display text-base font-semibold text-[#F5F5F5]">
                General
              </h2>
            </div>

            <div className="divide-y divide-white/[0.06]">
              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label htmlFor="setting-search-engine" className="text-sm font-medium text-[#F5F5F5]">
                    Default Search Engine
                  </label>
                  <p className="text-xs text-[#858991]">Used by Home and Browser omnibox</p>
                </div>
                <select
                  id="setting-search-engine"
                  value={settings.defaultSearchEngine}
                  onChange={(e) =>
                    onUpdateSettings({ defaultSearchEngine: e.target.value as SearchEngineId })
                  }
                  className="min-h-[44px] rounded-xl border border-white/[0.1] bg-[#15181D] px-3 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#D6A85C]"
                >
                  {Object.values(SEARCH_ENGINES).map((eng) => (
                    <option key={eng.id} value={eng.id} className="bg-[#101216]">
                      {eng.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label htmlFor="setting-viewport-mode" className="text-sm font-medium text-[#F5F5F5]">
                    Website Presentation Mode
                  </label>
                  <p className="text-xs text-[#858991]">Target user-agent profile for native engine</p>
                </div>
                <select
                  id="setting-viewport-mode"
                  value={settings.viewportModePreference}
                  onChange={(e) =>
                    onUpdateSettings({
                      viewportModePreference: e.target.value as 'mobile' | 'desktop',
                    })
                  }
                  className="min-h-[44px] rounded-xl border border-white/[0.1] bg-[#15181D] px-3 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#D6A85C]"
                >
                  <option value="mobile" className="bg-[#101216]">Mobile Site</option>
                  <option value="desktop" className="bg-[#101216]">Desktop Site</option>
                </select>
              </div>

              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label htmlFor="setting-appearance" className="text-sm font-medium text-[#F5F5F5]">
                    Appearance Contrast
                  </label>
                  <p className="text-xs text-[#858991]">Dark palette surface depth</p>
                </div>
                <select
                  id="setting-appearance"
                  value={settings.appearanceContrast}
                  onChange={(e) =>
                    onUpdateSettings({
                      appearanceContrast: e.target.value as 'obsidian' | 'midnight',
                    })
                  }
                  className="min-h-[44px] rounded-xl border border-white/[0.1] bg-[#15181D] px-3 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#D6A85C]"
                >
                  <option value="obsidian" className="bg-[#101216]">Obsidian (#08090B)</option>
                  <option value="midnight" className="bg-[#101216]">Midnight (#101216)</option>
                </select>
              </div>

              <SwitchRow
                id="setting-home-shortcuts"
                label="Show Quick Access on Home"
                checked={settings.showQuickAccessOnHome}
                onChange={(val) => onUpdateSettings({ showQuickAccessOnHome: val })}
              />
              <SwitchRow
                id="setting-home-recent"
                label="Show Recent Activity on Home"
                checked={settings.showRecentActivityOnHome}
                onChange={(val) => onUpdateSettings({ showRecentActivityOnHome: val })}
              />
              <SwitchRow
                id="setting-home-bookmarks"
                label="Show Bookmarks on Home"
                checked={settings.showBookmarksOnHome}
                onChange={(val) => onUpdateSettings({ showBookmarksOnHome: val })}
              />
            </div>
          </section>

          {/* Privacy & Security */}
          <section
            aria-labelledby="settings-privacy-heading"
            className="rounded-2xl border border-white/[0.08] bg-[#101216]/95 p-5"
          >
            <div className="flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 text-[#D6A85C]" aria-hidden="true" />
              <h2 id="settings-privacy-heading" className="font-display text-base font-semibold text-[#F5F5F5]">
                Privacy &amp; Security
              </h2>
            </div>

            {/* Honest Private Browsing Disclosure */}
            <div className="mb-3 rounded-xl border border-[#D6A85C]/25 bg-[#D6A85C]/8 p-3 text-xs text-[#F0D5A0] space-y-1">
              <p className="font-semibold text-[#F5F5F5] flex items-center gap-1.5">
                <EyeOff className="w-3.5 h-3.5 text-[#D6A85C] shrink-0" aria-hidden="true" />
                <span>Private Browsing Scope</span>
              </p>
              <p className="text-[#F0D5A0]/90 leading-relaxed">
                Private tabs prevent ZERO from saving local history or restoring private tabs across restarts. Private mode does not prevent tracking, IP visibility, fingerprinting, or third-party WebView cookies by visited sites, ISPs, or Telegram.
              </p>
            </div>

            <div className="divide-y divide-white/[0.06]">
              <SwitchRow
                id="setting-private-default"
                label="Private Browsing Default"
                description="Open new tabs without recording local history or restoring tabs"
                checked={settings.privateBrowsingDefault}
                onChange={(val) => onUpdateSettings({ privateBrowsingDefault: val })}
              />

              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label htmlFor="setting-cookies" className="text-sm font-medium text-[#F5F5F5]">
                    Cookie Policy
                  </label>
                  <p className="text-xs text-[#858991]">Preference only · Active engine/proxy required</p>
                </div>
                <select
                  id="setting-cookies"
                  value={settings.cookiePolicy}
                  onChange={(e) =>
                    onUpdateSettings({
                      cookiePolicy: e.target.value as ZeroSettings['cookiePolicy'],
                    })
                  }
                  className="min-h-[44px] rounded-xl border border-white/[0.1] bg-[#15181D] px-3 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#D6A85C]"
                >
                  <option value="block-third-party" className="bg-[#101216]">Block Third-Party</option>
                  <option value="standard" className="bg-[#101216]">Standard</option>
                  <option value="strict" className="bg-[#101216]">Strict Isolation</option>
                </select>
              </div>

              {/* Protection Preferences (Honest WebView Labels) */}
              <div className="py-3 space-y-2">
                <div className="rounded-xl border border-white/[0.08] bg-[#15181D]/80 p-2.5 text-xs text-[#858991] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#D6A85C] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Shield toggles store your preferred profile only — not enforced in Telegram WebView without a native engine or proxy filter.
                  </span>
                </div>
                <div className="divide-y divide-white/[0.06]">
                  <SwitchRow
                    id="setting-adblock"
                    label="Advertisement Blocking"
                    description="Preference only · Active engine/proxy required"
                    checked={settings.adBlockingEnabled}
                    onChange={(val) => onUpdateSettings({ adBlockingEnabled: val })}
                  />
                  <SwitchRow
                    id="setting-popups"
                    label="Pop-up Protection"
                    description="Preference only · Active engine/proxy required"
                    checked={settings.popupProtectionEnabled}
                    onChange={(val) => onUpdateSettings({ popupProtectionEnabled: val })}
                  />
                  <SwitchRow
                    id="setting-trackers"
                    label="Tracker Protection"
                    description="Preference only · Active engine/proxy required"
                    checked={settings.trackerProtectionEnabled}
                    onChange={(val) => onUpdateSettings({ trackerProtectionEnabled: val })}
                  />
                  <SwitchRow
                    id="setting-redirects"
                    label="Malicious Redirect Protection"
                    description="Preference only · Active engine/proxy required"
                    checked={settings.redirectProtectionEnabled}
                    onChange={(val) => onUpdateSettings({ redirectProtectionEnabled: val })}
                  />
                </div>
              </div>

              {/* Clear Browsing Data Controls */}
              <div className="py-3 space-y-3">
                <p className="text-xs font-medium uppercase tracking-wider text-[#858991]">
                  Clear Browsing Data
                </p>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#F5F5F5]">Browsing History</p>
                    <p className="text-xs text-[#858991] font-mono-tabular">
                      {historyCount} {historyCount === 1 ? 'entry' : 'entries'} stored locally
                    </p>
                  </div>
                  {confirmClearHistory ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('medium');
                          onClearHistory();
                          setConfirmClearHistory(false);
                        }}
                        className="min-h-[40px] px-3 rounded-xl bg-red-600 text-xs font-semibold text-white"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearHistory(false)}
                        className="min-h-[40px] px-3 rounded-xl border border-white/[0.08] text-xs text-[#858991]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={historyCount === 0}
                      onClick={() => setConfirmClearHistory(true)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#F5F5F5] hover:border-red-500/50 disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear History</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5F5F5]">Cache &amp; Same-Origin Site Data</p>
                    <p className="text-xs text-[#858991]">
                      Clears ZERO runtime caches &amp; accessible same-origin cookies
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={clearingCacheData}
                    onClick={() => void handleClearCacheAndSiteDataClick()}
                    className="min-h-[40px] px-3.5 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#F5F5F5] hover:border-[#D6A85C]/50 disabled:opacity-45 inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[#D6A85C]" />
                    <span>{clearingCacheData ? 'Clearing…' : 'Clear Cache'}</span>
                  </button>
                </div>

                {clearCacheStatus && (
                  <p role="status" className="rounded-xl border border-[#D6A85C]/25 bg-[#15181D] p-2.5 text-xs text-[#F0D5A0]">
                    {clearCacheStatus}
                  </p>
                )}

                {privateTabCount > 0 && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div>
                      <p className="text-sm font-medium text-[#F5F5F5]">Active Private Tabs</p>
                      <p className="text-xs text-[#858991] font-mono-tabular">
                        {privateTabCount} open in memory only
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('medium');
                        onCloseAllPrivateTabs();
                      }}
                      className="min-h-[40px] px-3.5 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#F0D5A0] hover:border-red-500/50 inline-flex items-center gap-1.5"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Close All Private</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Safe Browsing & Privacy Policy */}
              <div className="pt-3 space-y-2.5">
                <div className="rounded-xl border border-white/[0.08] bg-[#15181D] p-3 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#D6A85C] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-xs text-[#858991] space-y-1">
                    <p className="font-medium text-[#F5F5F5]">Safe Browsing Safeguards</p>
                    <p>
                      ZERO neutralizes unsafe URI schemes (<span className="font-mono-tabular text-[#F5F5F5]">javascript:</span>, <span className="font-mono-tabular text-[#F5F5F5]">data:</span>, <span className="font-mono-tabular text-[#F5F5F5]">vbscript:</span>), upgrades bare domains to HTTPS, and respects site <span className="font-mono-tabular text-[#F5F5F5]">X-Frame-Options</span> / <span className="font-mono-tabular text-[#F5F5F5]">CSP</span> policies.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-expanded={showPrivacyPolicy}
                  onClick={() => setShowPrivacyPolicy((prev) => !prev)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#F5F5F5] hover:border-[#D6A85C]/40 flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-[#D6A85C]" aria-hidden="true" />
                    <span>Privacy Policy Summary</span>
                  </span>
                  <span className="text-[#858991]">{showPrivacyPolicy ? 'Hide' : 'View'}</span>
                </button>

                {showPrivacyPolicy && (
                  <div className="rounded-xl border border-white/[0.08] bg-[#08090B]/90 p-3 text-xs text-[#858991] space-y-1.5 leading-relaxed">
                    <p className="text-[#F5F5F5] font-medium">Local-First Architecture</p>
                    <p>
                      ZERO contains no third-party analytics SDKs and runs no remote tracking telemetry. Non-private tabs, bookmarks, shortcuts, history, and preferences are stored locally in IndexedDB and localStorage on your device.
                    </p>
                    <p>
                      Inside Telegram Mini Apps, non-private settings, shortcuts, and bookmarks may optionally sync to your Telegram CloudStorage; private tabs and private browsing activity are never written to IndexedDB, localStorage, or CloudStorage.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Browser Preferences */}
          <section
            aria-labelledby="settings-browser-heading"
            className="rounded-2xl border border-white/[0.08] bg-[#101216]/95 p-5"
          >
            <div className="flex items-center gap-2 mb-3">
              <Globe className="w-4 h-4 text-[#D6A85C]" aria-hidden="true" />
              <h2 id="settings-browser-heading" className="font-display text-base font-semibold text-[#F5F5F5]">
                Browser Preferences
              </h2>
            </div>

            <div className="divide-y divide-white/[0.06]">
              <SwitchRow
                id="setting-new-tab-links"
                label="Open Links in New Tab"
                checked={settings.openLinksInNewTab}
                onChange={(val) => onUpdateSettings({ openLinksInNewTab: val })}
              />
              <SwitchRow
                id="setting-preserve-tabs"
                label="Preserve Tabs Across Sessions"
                checked={settings.preserveTabsAcrossSessions}
                onChange={(val) => onUpdateSettings({ preserveTabsAcrossSessions: val })}
              />

              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label htmlFor="setting-downloads" className="text-sm font-medium text-[#F5F5F5]">
                    Downloads
                  </label>
                  <p className="text-xs text-[#858991]">File confirmation behavior</p>
                </div>
                <select
                  id="setting-downloads"
                  value={settings.downloadBehavior}
                  onChange={(e) =>
                    onUpdateSettings({ downloadBehavior: e.target.value as 'ask' | 'auto' })
                  }
                  className="min-h-[44px] rounded-xl border border-white/[0.1] bg-[#15181D] px-3 text-sm text-[#F5F5F5]"
                >
                  <option value="ask" className="bg-[#101216]">Ask Before Saving</option>
                  <option value="auto" className="bg-[#101216]">Save Automatically</option>
                </select>
              </div>

              <div className="pt-3 space-y-2.5">
                <p className="text-xs font-medium text-[#858991]">Default Website Permissions</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['camera', 'microphone', 'location'] as const).map((perm) => (
                    <div key={perm} className="rounded-xl border border-white/[0.08] bg-[#15181D] p-2.5">
                      <label
                        htmlFor={`perm-${perm}`}
                        className="block text-xs text-[#858991] capitalize mb-1"
                      >
                        {perm}
                      </label>
                      <select
                        id={`perm-${perm}`}
                        value={settings.sitePermissions[perm]}
                        onChange={(e) =>
                          onUpdateSettings({
                            sitePermissions: {
                              ...settings.sitePermissions,
                              [perm]: e.target.value as 'ask' | 'deny',
                            },
                          })
                        }
                        className="w-full min-h-[36px] rounded-lg bg-[#101216] border border-white/[0.08] px-2 text-xs text-[#F5F5F5]"
                      >
                        <option value="ask">Ask</option>
                        <option value="deny">Deny</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Column 2: Network, Region & Proxy Manager */}
        <div className="space-y-6">
          <section
            aria-labelledby="settings-network-heading"
            className="rounded-2xl border border-white/[0.08] bg-[#101216]/95 p-5"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Network className="w-4 h-4 text-[#D6A85C]" aria-hidden="true" />
                <h2 id="settings-network-heading" className="font-display text-base font-semibold text-[#F5F5F5]">
                  Region &amp; Proxy Manager
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#858991]">
                {isOnline ? (
                  <Wifi className="w-3.5 h-3.5 text-[#D6A85C]" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>{isOnline ? 'Online' : 'Offline'}</span>
              </span>
            </div>

            {/* Honest Unconfigured Banner */}
            <div className="rounded-xl border border-[#D6A85C]/30 bg-[#D6A85C]/10 p-3.5 text-xs text-[#F0D5A0] space-y-1">
              <p className="font-semibold text-[#F5F5F5]">
                Proxy Status: Unconfigured (Backend Required)
              </p>
              <p className="text-[#F0D5A0]/90">
                Selecting a region saves your target routing profile only. Your IP address and network route remain direct until a backend proxy server is connected.
              </p>
            </div>

            {/* Summary Metrics */}
            <dl className="mt-4 rounded-xl border border-white/[0.08] bg-[#15181D] p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#858991]">Selected Target Region</dt>
                <dd className="font-medium text-[#F5F5F5]">
                  {selectedRegion?.name ?? settings.selectedRegion} ({settings.selectedRegion})
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#858991]">Connection Mode</dt>
                <dd className="font-medium text-[#F5F5F5]">
                  {settings.connectionMode === 'direct'
                    ? 'Direct Connection'
                    : settings.connectionMode === 'regional-proxy'
                    ? 'Regional Proxy (Pending Backend)'
                    : 'Split Routing (Pending Backend)'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#858991]">Endpoint State</dt>
                <dd className="text-[#858991]">Unconfigured</dd>
              </div>
            </dl>

            {/* Connection Mode Selector */}
            <div className="mt-4">
              <label htmlFor="setting-connection-mode" className="block text-xs font-medium text-[#858991] mb-1.5">
                Connection Mode
              </label>
              <select
                id="setting-connection-mode"
                value={settings.connectionMode}
                onChange={(e) =>
                  onUpdateSettings({ connectionMode: e.target.value as ConnectionMode })
                }
                className="w-full min-h-[44px] rounded-xl border border-white/[0.1] bg-[#15181D] px-3 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#D6A85C]"
              >
                <option value="direct" className="bg-[#101216]">Direct Connection (Active)</option>
                <option value="regional-proxy" className="bg-[#101216]">Regional Proxy (Backend Required)</option>
                <option value="split-routing" className="bg-[#101216]">Split Routing (Backend Required)</option>
              </select>
            </div>

            {/* Region List */}
            <div className="mt-5">
              <h3 className="text-xs font-medium text-[#858991] mb-2">
                Target Regions ({INITIAL_REGIONS.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {INITIAL_REGIONS.map((region) => {
                  const isSelected = settings.selectedRegion === region.code;
                  return (
                    <button
                      key={region.code}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        triggerHaptic('light');
                        onUpdateSettings({ selectedRegion: region.code as RegionCode });
                      }}
                      className={`min-h-[54px] rounded-xl border px-3 py-2 text-left transition-colors flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'border-[#D6A85C] bg-[#D6A85C]/12'
                          : 'border-white/[0.08] bg-[#15181D] hover:border-white/[0.18]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F5F5F5] truncate">
                          {region.name}
                        </p>
                        <p className="text-[11px] text-[#858991] truncate">
                          {region.cityHint} · Unconfigured
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-[#D6A85C] shrink-0">
                        {region.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Proxy Configuration Form */}
            <form onSubmit={handleSaveProxyConfig} className="mt-6 pt-5 border-t border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F5F5F5] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#D6A85C]" aria-hidden="true" />
                  <span>Proxy Endpoint Profile</span>
                </h3>
                <span className="text-[11px] text-[#858991]">Stored locally</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label htmlFor="proxy-host" className="block text-xs text-[#858991] mb-1">
                    Proxy Host
                  </label>
                  <input
                    id="proxy-host"
                    type="text"
                    value={proxyHost}
                    onChange={(e) => setProxyHost(e.target.value)}
                    placeholder="proxy.zero-edge.internal"
                    className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#15181D] px-3 text-sm text-[#F5F5F5] placeholder:text-[#858991]/70 focus:outline-none focus:border-[#D6A85C] font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="proxy-port" className="block text-xs text-[#858991] mb-1">
                    Port
                  </label>
                  <input
                    id="proxy-port"
                    type="text"
                    inputMode="numeric"
                    value={proxyPort}
                    onChange={(e) => setProxyPort(e.target.value)}
                    placeholder="8080"
                    className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#15181D] px-3 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#D6A85C] font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="proxy-protocol" className="block text-xs text-[#858991] mb-1">
                    Protocol
                  </label>
                  <select
                    id="proxy-protocol"
                    value={proxyProtocol}
                    onChange={(e) => setProxyProtocol(e.target.value as ProxyProtocol)}
                    className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#15181D] px-3 text-sm text-[#F5F5F5]"
                  >
                    <option value="HTTPS" className="bg-[#101216]">HTTPS Tunnel</option>
                    <option value="SOCKS5" className="bg-[#101216]">SOCKS5</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="proxy-username" className="block text-xs text-[#858991] mb-1">
                    Account Identifier (Optional)
                  </label>
                  <input
                    id="proxy-username"
                    type="text"
                    disabled={!proxyRequiresAuth}
                    value={proxyUsername}
                    onChange={(e) => setProxyUsername(e.target.value)}
                    placeholder={proxyRequiresAuth ? 'Username' : 'Auth disabled'}
                    className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#15181D] px-3 text-sm text-[#F5F5F5] disabled:opacity-45"
                  />
                </div>
              </div>

              <SwitchRow
                id="proxy-auth-toggle"
                label="Require Authentication Token"
                description="Credentials are requested securely at backend handshake, never stored in frontend code"
                checked={proxyRequiresAuth}
                onChange={setProxyRequiresAuth}
              />

              {proxyFormError && (
                <p role="alert" className="text-xs text-amber-400">
                  {proxyFormError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProxyHost('');
                    setProxyPort('8080');
                    setProxyProtocol('HTTPS');
                    setProxyRequiresAuth(false);
                    setProxyUsername('');
                    onUpdateSettings({
                      connectionMode: 'direct',
                      proxyConfig: {
                        host: '',
                        port: '8080',
                        protocol: 'HTTPS',
                        requiresAuth: false,
                        username: '',
                        updatedAt: null,
                      },
                    });
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl border border-white/[0.08] text-xs font-medium text-[#858991] hover:text-[#F5F5F5]"
                >
                  Reset Profile
                </button>

                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs sm:text-sm font-semibold hover:bg-[#F0D5A0] inline-flex items-center gap-1.5"
                >
                  {proxySavedNotice ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Profile Saved</span>
                    </>
                  ) : (
                    <span>Save Proxy Profile</span>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};
