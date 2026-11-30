import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Home,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { BrowserTab } from '../types/browser';
import { webBrowserEngine } from '../engine/browserEngine';
import { formatHostLabel } from '../utils/url';
import { getTelegramWebApp, isTelegramMiniApp } from '../utils/telegram';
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

  const frameSrc = assessment.frameSrcUrl ?? tab.url;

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
  // isolated by browser Same-Origin Policy until native WKWebView or RemoteBrowserEngine).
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
  const inTelegram = isTelegramMiniApp();

  if (!shouldRenderIframe) {
    const reasonText =
      runtimeErrorReason ??
      assessment.policyReason ??
      'Cross-origin framing restricted by destination server';

    return (
      <div
        data-testid="compatibility-notice"
        className="flex-1 w-full h-full min-h-0 bg-[#08090B]/95 overflow-y-auto flex items-center justify-center px-4 py-6"
      >
        <div className="max-w-md w-full rounded-2xl border border-white/[0.08] bg-[#101216]/95 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <SiteFavicon url={tab.url} title={tab.title} size="md" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#F5F5F5] truncate">
                {tab.title}
              </h2>
              <p className="mt-0.5 text-xs text-[#858991] font-mono-tabular break-all line-clamp-2">
                {tab.url}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-[#15181D]/85 p-3 space-y-1">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#F0D5A0]">
              <ShieldAlert className="w-3.5 h-3.5 text-[#D6A85C] shrink-0" aria-hidden="true" />
              <span>Blocked by {hostLabel} security policy</span>
            </p>
            <p className="text-xs text-[#858991] leading-relaxed">
              {hostLabel} sends <span className="font-mono-tabular text-[#F5F5F5]">{reasonText}</span>, preventing inline iframe embedding inside web apps. Full inline rendering requires a native WKWebView or remote browser engine.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {inTelegram ? (
              <button
                type="button"
                onClick={() => getTelegramWebApp()?.openLink?.(tab.url)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs font-semibold hover:bg-[#F0D5A0] inline-flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Externally</span>
              </button>
            ) : (
              <a
                href={tab.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3.5 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs font-semibold hover:bg-[#F0D5A0] inline-flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Externally</span>
              </a>
            )}

            {tab.backStack.length > 0 && (
              <button
                type="button"
                onClick={onGoBack}
                className="min-h-[40px] px-3 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#F5F5F5] hover:border-[#D6A85C]/40 inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyUrl}
              className="min-h-[40px] px-3 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#F5F5F5] hover:border-[#D6A85C]/40 inline-flex items-center gap-1.5 transition-colors"
            >
              {copiedUrl ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#D6A85C]" />
                  <span>Copied</span>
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
              className="min-h-[40px] px-3 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#858991] hover:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>

            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[40px] px-3 rounded-xl border border-white/[0.08] bg-[#15181D] text-xs font-medium text-[#858991] hover:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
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
      {/* Slim Frame Status Strip */}
      <div className="w-full px-3 py-1 border-b border-white/[0.08] bg-[#101216] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#858991] shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          {!iframeReady ? (
            <Loader2 className="w-3 h-3 text-[#D6A85C] animate-spin shrink-0" />
          ) : (
            <Globe className="w-3 h-3 text-[#D6A85C] shrink-0" />
          )}
          <span className="truncate">
            {iframeReady
              ? `${assessment.endpointNote ?? 'Web Preview'} · ${hostLabel}`
              : `Loading ${hostLabel}...`}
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
              setRuntimeErrorReason('Destination refused inline display');
              onLoadComplete(tab.id);
            }}
            className="text-[#D6A85C] hover:text-[#F0D5A0] inline-flex items-center gap-1"
          >
            <AlertTriangle className="w-3 h-3" />
            <span>Not Loading?</span>
          </button>
        </div>
      </div>

      {/* Dedicated Full-Viewport Website Area */}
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
          key={`${tab.id}-${tab.url}-${refreshNonce}`}
          data-testid="zero-browser-iframe"
          title={tab.title}
          src={frameSrc}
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
