import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { triggerHaptic } from '../utils/haptics';

interface PWAInstallControlProps {
  compact?: boolean;
}

export const PWAInstallControl: React.FC<PWAInstallControlProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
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
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            setShowIOSGuide(true);
          }}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#15181D] text-[#F5F5F5] font-medium transition-colors hover:border-[#D6A85C]/50 min-h-[44px] whitespace-nowrap shrink-0 ${
            compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-sm w-full sm:w-auto'
          }`}
        >
          <Share className="w-4 h-4 text-[#D6A85C]" />
          <span>Add to iPhone Home</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border border-white/[0.08] bg-[#101216] p-5 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <h3 id="ios-install-title" className="font-display text-lg font-semibold text-[#F5F5F5]">
                  Install ZERO on iPhone
                </h3>
                <button
                  type="button"
                  aria-label="Close installation guide"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#858991] hover:text-[#F5F5F5] hover:bg-white/[0.05]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2.5 text-sm text-[#858991]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-tabular text-xs text-[#D6A85C] mt-0.5">01</span>
                  <span>
                    Tap the <strong className="text-[#F5F5F5]">Share</strong> icon in Safari&apos;s bottom bar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-tabular text-xs text-[#D6A85C] mt-0.5">02</span>
                  <span>
                    Scroll down and select <strong className="text-[#F5F5F5]">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-tabular text-xs text-[#D6A85C] mt-0.5">03</span>
                  <span>Launch ZERO directly from your home screen in standalone mode.</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#D6A85C] text-[#08090B] font-semibold text-sm hover:bg-[#F0D5A0] transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
