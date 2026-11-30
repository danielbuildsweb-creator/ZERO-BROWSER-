import React from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { triggerHaptic } from '../utils/haptics';

interface PWAInstallControlProps {
  compact?: boolean;
}

export const PWAInstallControl: React.FC<PWAInstallControlProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isTelegram, install } = usePWAInstall();

  if (isTelegram || isInstalled || !isInstallable) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => {
        triggerHaptic('medium');
        void install();
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#D6A85C] text-[#08090B] font-semibold transition-colors hover:bg-[#F0D5A0] active:scale-[0.98] min-h-[44px] whitespace-nowrap shrink-0 ${
        compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-sm w-full sm:w-auto'
      }`}
    >
      <Download className="w-4 h-4" />
      <span>Install ZERO App</span>
    </button>
  );
};
