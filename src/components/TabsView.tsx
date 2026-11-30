import React from 'react';
import { EyeOff, Plus, X } from 'lucide-react';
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
}

export const TabsView: React.FC<TabsViewProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCreateTab,
  onCloseTab,
}) => {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-safe">
      <header className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-white/[0.08]">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#F5F5F5]">
            Tabs
          </h1>
          <p className="text-xs text-[#858991] font-mono-tabular mt-0.5">
            {tabs.length} {tabs.length === 1 ? 'tab' : 'tabs'} open · Preserved locally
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

      <div
        data-testid="tabs-grid"
        className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              data-testid={`tab-card-${tab.id}`}
              className={`relative rounded-2xl border p-4 transition-colors flex flex-col justify-between min-h-[132px] ${
                isActive
                  ? 'border-[#D6A85C] bg-[#15181D]'
                  : 'border-white/[0.08] bg-[#101216]/90 hover:border-white/[0.18]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  aria-label={`Switch to tab ${tab.title}`}
                  onClick={() => {
                    triggerHaptic('light');
                    onSelectTab(tab.id);
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left focus:outline-none"
                >
                  <SiteFavicon url={tab.url} title={tab.title} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F5F5F5]">
                      {tab.title}
                    </p>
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
                  triggerHaptic('light');
                  onSelectTab(tab.id);
                }}
                className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs text-[#858991] w-full text-left"
              >
                <span className="truncate">
                  {tab.isPrivate ? 'Private Session' : isActive ? 'Active Tab' : 'Background Tab'}
                </span>
                <span className="font-mono-tabular shrink-0">
                  {formatRelativeTime(tab.lastVisitedAt)}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
