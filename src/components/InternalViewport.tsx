import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Globe,
  Home,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { BrowserTab } from '../types/browser';
import {
  buildEmbeddableSearchUrl,
  extractSearchQueryFromUrl,
  webBrowserEngine,
} from '../engine/browserEngine';
import { formatHostLabel } from '../utils/url';
import { SiteFavicon } from './SiteFavicon';

interface InternalViewportProps {
  tab: BrowserTab;
  refreshNonce: number;
  openLinksInNewTab: boolean;
  onLoadComplete: (tabId: string) => void;
  onNavigateUrl: (url: string, forceNewTab?: boolean) => void;
  onRefresh: () => void;
  onGoBack: () => void;
  onGoHome: () => void;
}

export const InternalViewport: React.FC<InternalViewportProps> = ({
  tab,
  refreshNonce,
  openLinksInNewTab,
  onLoadComplete,
  onNavigateUrl,
  onRefresh,
  onGoBack,
  onGoHome,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const assessment = useMemo(
    () => webBrowserEngine.assessFrameCompatibility(tab.url),
    [tab.url]
  );
  const searchQuery = useMemo(() => extractSearchQueryFromUrl(tab.url), [tab.url]);

  const [runtimeBlocked, setRuntimeBlocked] = useState(false);
  const [runtimeErrorReason, setRuntimeErrorReason] = useState<string | null>(null);
  const [iframeReady, setIframeReady] = useState(false);
  const [forceFrameAttempt, setForceFrameAttempt] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Reset per-navigation state
  useEffect(() => {
    setRuntimeBlocked(false);
    setRuntimeErrorReason(null);
    setIframeReady(false);
    setForceFrameAttempt(false);
  }, [tab.id, tab.url, refreshNonce]);

  const shouldRenderIframe =
    assessment.allowsInlineFrame ? !runtimeBlocked : forceFrameAttempt && !runtimeBlocked;

  // Listen for CSP frame-ancestors violations and load timeouts while iframe is active
  useEffect(() => {
    if (!shouldRenderIframe) return;

    const handleCspViolation = (event: SecurityPolicyViolationEvent) => {
      if (
        event.violatedDirective.includes('frame') &&
        tab.url.toLowerCase().includes(assessment.host.toLowerCase())
      ) {
        setRuntimeBlocked(true);
        setRuntimeErrorReason('Blocked by Content-Security-Policy');
        onLoadComplete(tab.id);
      }
    };

    window.addEventListener('securitypolicyviolation', handleCspViolation);

    const timeoutId = window.setTimeout(() => {
      setIframeReady((loaded) => {
        if (!loaded) {
          onLoadComplete(tab.id);
        }
        return loaded;
      });
    }, 10000);

    return () => {
      window.removeEventListener('securitypolicyviolation', handleCspViolation);
      window.clearTimeout(timeoutId);
    };
  }, [shouldRenderIframe, tab.id, tab.url, assessment.host, onLoadComplete]);

  // Attach same-origin anchor interception when accessible (cross-origin frames are
  // isolated by browser Same-Origin Policy until native WKWebView integration).
  const attachAccessibleDocumentHandlers = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc) return;
      doc.addEventListener(
        'click',
        (event) => {
          const target = event.target as HTMLElement | null;
          const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
          if (!anchor) return;
          const decision = webBrowserEngine.decidePolicyForLink({
            url: anchor.getAttribute('href') || '',
            currentUrl: tab.url,
            target: anchor.getAttribute('target') || undefined,
            openLinksInNewTab,
          });
          if (decision.action === 'same-page-anchor') {
            return;
          }
          event.preventDefault();
          if (decision.action === 'allow-in-current-tab') {
            onNavigateUrl(decision.url, false);
          } else if (decision.action === 'open-in-new-zero-tab') {
            onNavigateUrl(decision.url, true);
          }
        },
        true
      );
    } catch {
      // Cross-origin frame access is intentionally restricted by Same-Origin Policy
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(tab.url);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const hostLabel = formatHostLabel(tab.url);

  if (!shouldRenderIframe) {
    const reasonText =
      runtimeErrorReason ??
      assessment.policyReason ??
      'Cross-origin framing restricted by destination server';

    return (
      <div
        data-testid="compatibility-notice"
        className="flex-1 w-full h-full min-h-0 bg-[#08090B]/95 overflow-y-auto flex flex-col justify-center px-5 sm:px-8 py-6"
      >
        <div className="max-w-xl mx-auto w-full">
          <div className="flex items-start gap-3.5">
            <SiteFavicon url={tab.url} title={tab.title} size="lg" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg sm:text-2xl font-semibold text-[#F5F5F5] truncate">
                {tab.title}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-[#858991] font-mono-tabular truncate">
                {tab.url}
              </p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/[0.08] space-y-2.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-semibold text-[#F5F5F5]">
              <ShieldAlert className="w-4 h-4 text-[#D6A85C] shrink-0" aria-hidden="true" />
              <span>Inline Viewing Restricted by {hostLabel}</span>
            </div>
            <p className="text-sm text-[#858991] leading-relaxed">
              {hostLabel} blocks web iframe embedding ({reasonText}). Temporary iframe preview respects this security restriction and keeps you inside ZERO. Full rendering, authentication, cookies, and link handling for this site require ZERO&apos;s native iOS Apple WKWebView engine.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            {searchQuery && (
              <button
                type="button"
                onClick={() => onNavigateUrl(buildEmbeddableSearchUrl(searchQuery), false)}
                className="min-h-[44px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs sm:text-sm font-semibold hover:bg-[#F0D5A0] inline-flex items-center gap-2 transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>View Search in Bing inside ZERO</span>
              </button>
            )}

            {!searchQuery && assessment.host.endsWith('bing.com') && (
              <button
                type="button"
                onClick={() => onNavigateUrl(buildEmbeddableSearchUrl('ZERO browser'), false)}
                className="min-h-[44px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs sm:text-sm font-semibold hover:bg-[#F0D5A0] inline-flex items-center gap-2 transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>Open Bing Search inside ZERO</span>
              </button>
            )}

            {tab.backStack.length > 0 && (
              <button
                type="button"
                onClick={onGoBack}
                className="min-h-[44px] px-4 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs sm:text-sm font-medium text-[#F5F5F5] hover:border-[#D6A85C]/40 inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Go Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyUrl}
              className="min-h-[44px] px-3.5 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#F5F5F5] hover:border-[#D6A85C]/40 inline-flex items-center gap-1.5 transition-colors"
            >
              {copiedUrl ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#D6A85C]" />
                  <span>Copied URL</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#858991]" />
                  <span>Copy URL</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setRuntimeBlocked(false);
                setForceFrameAttempt(true);
                setIframeReady(false);
              }}
              className="min-h-[44px] px-3.5 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#858991] hover:text-[#F5F5F5] hover:border-white/[0.2] inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Test Live Frame</span>
            </button>

            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[44px] px-3.5 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#858991] hover:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>ZERO Home</span>
            </button>
          </div>

          <div className="mt-6 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-[#858991]">
            <span>Destinations supporting temporary iframe preview:</span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateUrl('https://www.wikipedia.org', false)}
                className="text-[#D6A85C] hover:text-[#F0D5A0] underline-offset-4 hover:underline"
              >
                wikipedia.org
              </button>
              <button
                type="button"
                onClick={() => onNavigateUrl('https://www.bing.com/search?q=ZERO+browser', false)}
                className="text-[#D6A85C] hover:text-[#F0D5A0] underline-offset-4 hover:underline"
              >
                bing.com/search
              </button>
              <button
                type="button"
                onClick={() => onNavigateUrl('https://example.com', false)}
                className="text-[#D6A85C] hover:text-[#F0D5A0] underline-offset-4 hover:underline"
              >
                example.com
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="internal-browser-viewport"
      className="flex-1 w-full h-full min-h-0 flex flex-col bg-[#08090B]"
    >
      {/* Full-bleed Edge-to-Edge Frame Status Strip */}
      <div className="w-full px-3 py-1.5 border-b border-white/[0.08] bg-[#101216] flex flex-wrap items-center justify-between gap-2 text-xs text-[#858991] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {!iframeReady ? (
            <Loader2 className="w-3.5 h-3.5 text-[#D6A85C] animate-spin shrink-0" />
          ) : (
            <Globe className="w-3.5 h-3.5 text-[#D6A85C] shrink-0" />
          )}
          <span className="truncate">
            {iframeReady ? `Web Preview · ${hostLabel}` : `Loading ${hostLabel}...`}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            className="text-[#858991] hover:text-[#F5F5F5] inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reload</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRuntimeBlocked(true);
              setRuntimeErrorReason('Refused to connect or display inline');
              onLoadComplete(tab.id);
            }}
            className="text-[#D6A85C] hover:text-[#F0D5A0] inline-flex items-center gap-1"
          >
            <AlertTriangle className="w-3 h-3" />
            <span>Site Refused Frame?</span>
          </button>
        </div>
      </div>

      {/* Full-Width, Full-Height Dedicated Website Viewing Area (No Cards, No Padding, No Borders) */}
      <div className="relative flex-1 w-full min-h-0 bg-white overflow-hidden">
        {!iframeReady && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#08090B]/95 text-center px-4 pointer-events-none">
            <Loader2 className="w-6 h-6 text-[#D6A85C] animate-spin mb-2.5" />
            <p className="text-sm font-medium text-[#F5F5F5]">Loading {hostLabel}</p>
            <p className="text-xs text-[#858991] mt-1 font-mono-tabular truncate max-w-xs">
              {tab.url}
            </p>
          </div>
        )}
        <iframe
          ref={iframeRef}
          key={`${tab.id}-${refreshNonce}`}
          data-testid="zero-browser-iframe"
          title={tab.title}
          src={tab.url}
          sandbox="allow-scripts allow-same-origin allow-forms"
          referrerPolicy="no-referrer-when-downgrade"
          onLoad={() => {
            setIframeReady(true);
            attachAccessibleDocumentHandlers();
            onLoadComplete(tab.id);
          }}
          onError={() => {
            setRuntimeBlocked(true);
            setRuntimeErrorReason('Navigation failed or blocked by destination');
            onLoadComplete(tab.id);
          }}
          className="block w-full h-full border-0 bg-white"
        />
      </div>
    </div>
  );
};
