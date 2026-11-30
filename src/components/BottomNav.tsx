import React from 'react';
import { Bookmark, Compass, Home, Layers, Settings } from 'lucide-react';
import { NavScreen } from '../types/browser';
import { triggerHaptic } from '../utils/haptics';

interface BottomNavProps {
  activeScreen: NavScreen;
  tabCount: number;
  onSelectScreen: (screen: NavScreen) => void;
}

const NAV_ITEMS: Array<{
  id: NavScreen;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'browser', label: 'Browser', Icon: Compass },
  { id: 'tabs', label: 'Tabs', Icon: Layers },
  { id: 'bookmarks', label: 'Bookmarks', Icon: Bookmark },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeScreen,
  tabCount,
  onSelectScreen,
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="relative shrink-0 w-full z-40 border-t border-white/[0.08] bg-[#08090B]/92 backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid max-w-4xl grid-cols-5 items-center h-14">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeScreen === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              aria-label={id === 'tabs' ? `Tabs (${tabCount} open)` : label}
              onClick={() => {
                triggerHaptic('light');
                onSelectScreen(id);
              }}
              className={`relative flex flex-col items-center justify-center min-h-[44px] w-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85C]/70 rounded-lg ${
                isActive ? 'text-[#D6A85C]' : 'text-[#858991] hover:text-[#F5F5F5]'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon className="w-5 h-5" />
                {id === 'tabs' && (
                  <span
                    data-testid="bottom-nav-tab-count"
                    className={`ml-1 font-mono-tabular text-[10px] font-semibold leading-none ${
                      isActive ? 'text-[#F0D5A0]' : 'text-[#858991]'
                    }`}
                  >
                    {tabCount}
                  </span>
                )}
              </div>
              <span className="mt-1 text-[10px] font-medium leading-none tracking-tight whitespace-nowrap">
                {label}
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[#D6A85C]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
