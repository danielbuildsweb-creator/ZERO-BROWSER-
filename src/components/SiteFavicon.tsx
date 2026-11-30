import React, { useState } from 'react';
import { Globe } from 'lucide-react';
import { formatHostLabel, getFaviconUrl } from '../utils/url';

interface SiteFaviconProps {
  url: string;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const SiteFavicon: React.FC<SiteFaviconProps> = ({ url, title, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const faviconUrl = getFaviconUrl(url);
  const host = formatHostLabel(url);
  const initial = (title || host || 'Z').replace(/^www\./, '').charAt(0).toUpperCase();

  const boxSize =
    size === 'sm' ? 'w-7 h-7 rounded-lg text-xs' : size === 'lg' ? 'w-11 h-11 rounded-xl text-base' : 'w-9 h-9 rounded-xl text-sm';

  if (url.startsWith('zero://')) {
    return (
      <div
        className={`${boxSize} flex items-center justify-center bg-[#D6A85C]/15 border border-[#D6A85C]/30 text-[#F0D5A0] font-display font-bold shrink-0`}
        aria-hidden="true"
      >
        0
      </div>
    );
  }

  if (!faviconUrl || failed) {
    return (
      <div
        className={`${boxSize} flex items-center justify-center bg-[#15181D] border border-white/[0.08] text-[#F5F5F5] font-display font-semibold shrink-0`}
        aria-hidden="true"
      >
        {initial || <Globe className="w-4 h-4 text-[#858991]" />}
      </div>
    );
  }

  return (
    <div
      className={`${boxSize} flex items-center justify-center bg-[#15181D] border border-white/[0.08] overflow-hidden shrink-0`}
    >
      <img
        src={faviconUrl}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-5 h-5 object-contain"
      />
    </div>
  );
};
