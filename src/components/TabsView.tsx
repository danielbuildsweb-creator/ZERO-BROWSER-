import React from 'react';
import { EyeOff, Globe, Layers, Plus, Shield, Trash2, X } from 'lucide-react';
import { BrowserTab } from '../types/browser';
import { formatHostLabel, formatRelativeTime } from '../utils/url';
import { triggerHaptic } from '../utils/haptics';
import { SiteFavicon } from './SiteFavicon';

interface TabsViewProps {
  tabs: BrowserTab[];
  activeTabId: string;
  onSelectTab: (tabId: string) => void;
  onCreateTab: (isPrivate?: boolean) => void;
  onCloseTab: (tabId: string) => void;
  onCloseAllPrivateTabs: () => void;
}

export const TabsView: React.FC<TabsViewProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCreateTab,
  onCloseTab,
  onCloseAllPrivateTabs,
}) => {
  const standardTabs = tabs.filter((t) => !t.isPrivate);
  const privateTabs = tabs.filter((t) => t.isPrivate);

  const renderTabCard = (tab: BrowserTab) => {
    const isActive = tab.id === activeTabId;
    return (
      <div
        key={tab.id}
        data-testid={`tab-card-${tab.id}`}
        className={`relative rounded-2xl border p-4 transition-colors flex flex-col justify-between min-h-[132px] ${
          isActive
            ? 'border-[#D6A85C] bg-[#15181D]'
            : tab.isPrivate
              ? 'border-[#D6A85C]/25 bg-[#101216]/95 hover:border-[#D6A85C]/45'
              : 'border-white/[0.08] bg-[#101216]/90 hover:border-white/[0.18]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            aria-label={`Switch to tab ${tab.title}`}
            onClick={() => {
              triggerHaptic('selection');
              onSelectTab(tab.id);
            }}
            className="flex items-center gap-3 min-w-0 flex-1 text-left focus:outline-none"
          >
            <SiteFavicon url={tab.url} title={tab.title} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                {tab.isPrivate && (
                  <EyeOff className="w-3.5 h-3.5 text-[#D6A85C] shrink-0" aria-hidden="true" />
                )}
                <p className="truncate text-sm font-semibold text-[#F5F5F5]">{tab.title}</p>
              </div>
              <p className="truncate text-xs text-[#858991] font-mono-tabular mt-0.5">
                {formatHostLabel(tab.url)}
              </p>
            </div>
          </button>

          <button
            type="button"
            aria-label={`Close tab ${tab.title}`}
            onClick={() => {
              triggerHaptic('light');
              onCloseTab(tab.id);
            }}
            className="min-h-[40px] min-w-[40px] -mr-1.5 -mt-1.5 flex items-center justify-center rounded-xl text-[#858991] hover:text-[#F5F5F5] hover:bg-white/[0.08] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            onSelectTab(tab.id);
          }}
          className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs text-[#858991] w-full text-left"
        >
          <span className="truncate inline-flex items-center gap-1.5">
            {tab.isPrivate ? (
              <span className="text-[#F0D5A0]">Private Session</span>
            ) : isActive ? (
              <span className="text-[#D6A85C]">Active Tab</span>
            ) : (
              <span>Standard Tab</span>
            )}
          </span>
          <span className="font-mono-tabular shrink-0">
            {formatRelativeTime(tab.lastVisitedAt)}
          </span>
        </button>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-safe">
      <header className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-white/[0.08]">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#F5F5F5]">
            Tabs
          </h1>
          <p className="text-xs text-[#858991] font-mono-tabular mt-0.5">
            {standardTabs.length} standard · {privateTabs.length} private
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onCreateTab(true);
            }}
            className="min-h-[44px] px-3.5 rounded-xl border border-white/[0.08] bg-[#101216] text-xs font-medium text-[#F5F5F5] hover:border-[#D6A85C]/50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <EyeOff className="w-3.5 h-3.5 text-[#D6A85C]" />
            <span>Private Tab</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              onCreateTab(false);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs sm:text-sm font-semibold hover:bg-[#F0D5A0] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Tab</span>
          </button>
        </div>
      </header>

      {/* Private Browsing Section */}
      <section aria-labelledby="private-tabs-heading" className="mt-5">
        <div className="rounded-2xl border border-white/[0.08] bg-[#101216]/90 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#D6A85C]" aria-hidden="true" />
              <h2 id="private-tabs-heading" className="font-display text-sm sm:text-base font-semibold text-[#F5F5F5]">
                Private Tabs ({privateTabs.length})
              </h2>
            </div>

            {privateTabs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  onCloseAllPrivateTabs();
                }}
                className="min-h-[38px] px-3 rounded-xl border border-white/[0.1] bg-[#15181D] text-xs font-medium text-[#F0D5A0] hover:border-red-500/50 hover:text-red-300 inline-flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Close All Private Tabs</span>
              </button>
            )}
          </div>

          <p className="text-xs text-[#858991] leading-relaxed">
            Private mode prevents ZERO from saving local browsing history and restores no private tabs after closing or restarting. It does not guarantee anonymity from websites, internet providers, network administrators, or Telegram.
          </p>

          {privateTabs.length > 0 ? (
            <div
              data-testid="private-tabs-grid"
              className="pt-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              {privateTabs.map(renderTabCard)}
            </div>
          ) : (
            <div className="pt-1 flex items-center justify-between gap-3 text-xs text-[#858991] border-t border-white/[0.06]">
              <span>No active private tabs.</span>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onCreateTab(true);
                }}
                className="min-h-[36px] px-2 text-[#D6A85C] hover:text-[#F0D5A0] font-medium"
              >
                Open Private Tab
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Standard Tabs Section */}
      <section aria-labelledby="standard-tabs-heading" className="mt-6">
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-[#D6A85C]" aria-hidden="true" />
          <h2 id="standard-tabs-heading" className="font-display text-sm sm:text-base font-semibold text-[#F5F5F5]">
            Standard Tabs ({standardTabs.length})
          </h2>
        </div>

        {standardTabs.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#101216]/85 p-8 text-center flex flex-col items-center gap-2.5">
            <Globe className="w-6 h-6 text-[#858991]" aria-hidden="true" />
            <p className="text-sm text-[#858991]">No standard tabs open right now.</p>
            <button
              type="button"
              onClick={() => onCreateTab(false)}
              className="min-h-[40px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs font-semibold hover:bg-[#F0D5A0]"
            >
              Open Standard Tab
            </button>
          </div>
        ) : (
          <div
            data-testid="tabs-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
          >
            {standardTabs.map(renderTabCard)}
          </div>
        )}
      </section>
    </div>
  );
};
