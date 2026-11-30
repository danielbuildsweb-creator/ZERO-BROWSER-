import React, { useState } from 'react';
import { Globe } from 'lucide-react';
import { formatHostLabel, getFaviconUrl } from '../utils/url';

interface SiteFaviconProps {
  url: string;
  title?: string;
  iconKey?: string;
  size?: 'sm' | 'md' | 'lg';
}

function resolveBrandKey(url: string, iconKey?: string): string | null {
  if (iconKey) return iconKey.toLowerCase();
  const host = formatHostLabel(url).toLowerCase();
  if (host === 'google.com' || host.endsWith('.google.com')) return 'google';
  if (host === 'youtube.com' || host.endsWith('.youtube.com')) return 'youtube';
  if (host === 'facebook.com' || host.endsWith('.facebook.com') || host === 'fb.com') return 'facebook';
  if (host === 'reddit.com' || host.endsWith('.reddit.com')) return 'reddit';
  if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) return 'linkedin';
  if (host === 'wikipedia.org' || host.endsWith('.wikipedia.org')) return 'wikipedia';
  if (host === 'x.com' || host === 'twitter.com' || host.endsWith('.x.com')) return 'x';
  return null;
}

const BrandMark: React.FC<{ brand: string; iconSize: number }> = ({ brand, iconSize }) => {
  switch (brand) {
    case 'google':
      return (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#FF0033"
            d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.52 3.57 12 3.57 12 3.57s-7.52 0-9.38.5A3.01 3.01 0 0 0 .5 6.2C0 8.07 0 12 0 12s0 3.93.5 5.8a3.01 3.01 0 0 0 2.12 2.13c1.86.5 9.38.5 9.38.5s7.52 0 9.38-.5a3.01 3.01 0 0 0 2.12-2.13c.5-1.87.5-5.8.5-5.8s0-3.93-.5-5.8z"
          />
          <path fill="#FFFFFF" d="M9.6 15.6V8.4l6.24 3.6-6.24 3.6z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#1877F2" />
          <path
            fill="#FFFFFF"
            d="M15.67 15.32l.49-3.17h-3.04V10.1c0-.87.43-1.71 1.79-1.71h1.38V5.69s-1.26-.21-2.46-.21c-2.51 0-4.15 1.52-4.15 4.28v2.39H6.9v3.17h2.78V23a11.1 11.1 0 0 0 3.44 0v-7.68h2.55z"
          />
        </svg>
      );
    case 'reddit':
      return (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#FF4500" />
          <path
            fill="#FFFFFF"
            d="M18.67 12.2a1.47 1.47 0 0 0-2.5-.97 7.18 7.18 0 0 0-3.91-1.24l.67-3.14 2.18.46a1.04 1.04 0 1 0 .14-.92l-2.45-.52a.46.46 0 0 0-.54.35l-.75 3.53a7.21 7.21 0 0 0-3.97 1.24 1.47 1.47 0 1 0-1.62 2.41c-.03.22-.05.45-.05.68 0 2.71 3.16 4.91 7.05 4.91s7.05-2.2 7.05-4.91c0-.22-.02-.44-.05-.65.45-.25.75-.73.75-1.23zM9.4 13.7a1.05 1.05 0 1 1 2.1 0 1.05 1.05 0 0 1-2.1 0zm5.87 2.81c-.72.72-2.09.77-3.27.77s-2.55-.05-3.27-.77a.36.36 0 0 1 .5-.5c.46.46 1.44.62 2.77.62s2.31-.16 2.77-.62a.36.36 0 0 1 .5.5zm-.17-1.76a1.05 1.05 0 1 1 0-2.1 1.05 1.05 0 0 1 0 2.1z"
          />
        </svg>
      );
    case 'linkedin':
      return (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
          <path
            fill="#FFFFFF"
            d="M7.5 9.8h2.2v7H7.5v-7zm1.1-3.5a1.28 1.28 0 1 1 0 2.56 1.28 1.28 0 0 1 0-2.56zm3.2 3.5h2.1v.96h.03c.29-.55 1.01-1.14 2.08-1.14 2.22 0 2.63 1.46 2.63 3.36v3.82h-2.2v-3.39c0-.81-.02-1.85-1.13-1.85-1.13 0-1.3.88-1.3 1.79v3.45h-2.2v-7z"
          />
        </svg>
      );
    case 'wikipedia':
      return (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#F5F5F5" />
          <path
            fill="#101216"
            d="M5.4 7.7h2.7v.55l-.76.12 2.14 5.38 1.41-3.16-.95-2.22-.7-.12V7.7h2.65v.55l-.7.12.78 1.85.8-1.85-.7-.12V7.7h2.42v.55l-.76.12-1.14 2.5 1.47 3.24 2.12-5.74-.78-.12V7.7h2.4v.55l-.72.14-3.14 8.2h-.64l-1.56-3.44-1.64 3.44h-.64L6.16 8.37l-.76-.12V7.7z"
          />
        </svg>
      );
    case 'x':
      return (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#F5F5F5"
            d="M17.85 3.5h2.85l-6.23 7.12L21.8 20.5h-5.74l-4.5-5.88-5.14 5.88H3.57l6.66-7.61L3.2 3.5h5.89l4.06 5.37L17.85 3.5zm-1 15.27h1.58L8.24 5.14H6.54l10.31 13.63z"
          />
        </svg>
      );
    default:
      return null;
  }
};

export const SiteFavicon: React.FC<SiteFaviconProps> = ({ url, title, iconKey, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const brand = resolveBrandKey(url, iconKey);
  const faviconUrl = getFaviconUrl(url);
  const host = formatHostLabel(url);
  const initial = (title || host || 'Z').replace(/^www\./, '').charAt(0).toUpperCase();

  const boxSize =
    size === 'sm' ? 'w-7 h-7 rounded-lg text-xs' : size === 'lg' ? 'w-11 h-11 rounded-xl text-base' : 'w-9 h-9 rounded-xl text-sm';
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 24 : 20;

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

  if (brand) {
    return (
      <div
        className={`${boxSize} flex items-center justify-center bg-[#15181D] border border-white/[0.08] shrink-0`}
        aria-hidden="true"
      >
        <BrandMark brand={brand} iconSize={iconSize} />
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
