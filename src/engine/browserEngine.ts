import { BrowserTab, SearchEngineId, ZeroSettings } from '../types/browser';
import { formatHostLabel, getFaviconUrl, resolveAddressInput, SEARCH_ENGINES } from '../utils/url';
import { isTelegramMiniApp } from '../utils/telegram';

export interface EngineCapabilities {
  runtime: 'web-foundation' | 'ios-wkwebview' | 'remote-chromium';
  hostEnvironment: 'web' | 'telegram-mini-app';
  supportsArbitraryFrameEmbedding: boolean;
  supportsFullWebRendering: boolean;
  supportsCrossOriginJsExecution: boolean;
  supportsNativeCookiesAndAuth: boolean;
  supportsPersistentNativeSessions: boolean;
  supportsNetworkAdInterception: boolean;
  supportsProxyTunnelRouting: boolean;
  supportsDownloadInterception: boolean;
  supportsUserAgentSpoofing: boolean;
}

export interface FrameCompatibilityAssessment {
  status: 'internal' | 'embeddable' | 'frame-blocked';
  host: string;
  resolutionStrategy: 'internal' | 'direct-iframe' | 'official-embed-endpoint' | 'restricted';
  frameSrcUrl?: string;
  endpointNote?: string;
  policyReason?: string;
  allowsInlineFrame: boolean;
}

export type NavigationPolicyDecision =
  | { action: 'allow-in-current-tab'; url: string }
  | { action: 'open-in-new-zero-tab'; url: string }
  | { action: 'same-page-anchor'; hash: string }
  | { action: 'block-unsafe-scheme'; reason: string };

export interface NavigationActionInput {
  url: string;
  currentUrl: string;
  target?: string;
  isNewWindowRequest?: boolean;
  openLinksInNewTab?: boolean;
}

/**
 * Contract for the future native iOS Apple WKWebView bridge (Phase 2).
 * Separating the browser UI from this interface allows replacing the temporary
 * web iframe adapter without rewriting tabs, address bar, bookmarks, or history.
 */
export interface WKWebViewEngineConfig {
  allowsBackForwardNavigationGestures: boolean;
  javaScriptEnabled: boolean;
  viewportMode: 'mobile' | 'desktop';
  cookiePolicy: ZeroSettings['cookiePolicy'];
  contentBlockingRulesEnabled: boolean;
  persistentDataStore: boolean;
  downloadDelegateEnabled: boolean;
}

export interface NativeWKWebViewBridge {
  readonly engineName: 'AppleWKWebView';
  configure(config: WKWebViewEngineConfig): Promise<void>;
  loadRequest(tabId: string, url: string): Promise<void>;
  reload(tabId: string): Promise<void>;
  goBack(tabId: string): Promise<void>;
  goForward(tabId: string): Promise<void>;
  evaluateJavaScript(tabId: string, script: string): Promise<unknown>;
  decidePolicyForNavigationAction(input: NavigationActionInput): NavigationPolicyDecision;
  listSessionCookies(domain: string): Promise<Array<{ name: string; domain: string }>>;
  handleDownload(request: { url: string; suggestedFilename?: string; mimeType?: string }): Promise<void>;
}

export interface BrowserEngineAdapter {
  readonly capabilities: EngineCapabilities;
  resolveNavigationTarget(rawInput: string, engine: SearchEngineId): {
    url: string;
    title: string;
    isInternal: boolean;
    engineUsed?: SearchEngineId;
  };
  evaluateCompatibility(url: string): BrowserTab['compatibilityStatus'];
  assessFrameCompatibility(url: string): FrameCompatibilityAssessment;
  decidePolicyForLink(input: NavigationActionInput): NavigationPolicyDecision;
}

interface RestrictedHostRule {
  pattern: RegExp;
  reason: string;
  allowPathPattern?: RegExp;
}

/**
 * Verified host framing policies observed via live HTTP header and Chromium checks.
 * Never attempts to bypass security headers; used to detect and explain refusal inside ZERO.
 */
const VERIFIED_RESTRICTED_HOSTS: RestrictedHostRule[] = [
  {
    pattern: /(^|\.)google\.com$/i,
    reason: 'X-Frame-Options: SAMEORIGIN',
  },
  {
    pattern: /(^|\.)youtube\.com$/i,
    reason: 'X-Frame-Options: SAMEORIGIN',
    allowPathPattern: /^\/embed\//i,
  },
  {
    pattern: /(^|\.)bing\.com$/i,
    reason: 'X-Frame-Options: SAMEORIGIN (except /search)',
    allowPathPattern: /^\/search/i,
  },
  {
    pattern: /(^|\.)facebook\.com$/i,
    reason: 'X-Frame-Options: DENY',
  },
  {
    pattern: /(^|\.)reddit\.com$/i,
    reason: 'X-Frame-Options: SAMEORIGIN',
  },
  {
    pattern: /(^|\.)linkedin\.com$/i,
    reason: 'X-Frame-Options: SAMEORIGIN & Content-Security-Policy',
  },
  {
    pattern: /^(x|twitter)\.com$|(^|\.)(x|twitter)\.com$/i,
    reason: 'X-Frame-Options: SAMEORIGIN & CSP frame-ancestors',
  },
  {
    pattern: /(^|\.)duckduckgo\.com$/i,
    reason: "X-Frame-Options: SAMEORIGIN & CSP frame-ancestors 'self'",
  },
  {
    pattern: /(^|\.)github\.com$/i,
    reason: "X-Frame-Options: DENY & CSP frame-ancestors 'none'",
  },
];

function resolveOfficialEmbedEndpoint(parsed: URL): { frameSrcUrl: string; endpointNote: string } | null {
  const host = parsed.hostname.toLowerCase();

  // Google Web Search supports official ?igu=1 framing on /webhp and /search without bypassing security headers
  if (/(^|\.)google\.com$/i.test(host)) {
    if (parsed.pathname === '/' || parsed.pathname === '/webhp') {
      const target = new URL('https://www.google.com/webhp');
      parsed.searchParams.forEach((value, key) => target.searchParams.set(key, value));
      target.searchParams.set('igu', '1');
      return {
        frameSrcUrl: target.toString(),
        endpointNote: 'Google Iframe Mode',
      };
    }
    if (parsed.pathname === '/search' && parsed.searchParams.has('q')) {
      const target = new URL(parsed.toString());
      target.searchParams.set('igu', '1');
      return {
        frameSrcUrl: target.toString(),
        endpointNote: 'Google Search (Iframe Mode)',
      };
    }
  }

  // Individual YouTube video links map to YouTube's official /embed/<id> player while preserving original URL
  if (/(^|\.)youtube\.com$/i.test(host)) {
    if (parsed.pathname === '/watch') {
      const videoId = parsed.searchParams.get('v');
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          frameSrcUrl: `https://www.youtube.com/embed/${videoId}`,
          endpointNote: 'YouTube Official Embed',
        };
      }
    }
    const shortsMatch = parsed.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{6,20})/);
    if (shortsMatch) {
      return {
        frameSrcUrl: `https://www.youtube.com/embed/${shortsMatch[1]}`,
        endpointNote: 'YouTube Official Embed',
      };
    }
  }

  if (host === 'youtu.be') {
    const videoId = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        frameSrcUrl: `https://www.youtube.com/embed/${videoId}`,
        endpointNote: 'YouTube Official Embed',
      };
    }
  }

  return null;
}

export class WebFoundationEngine implements BrowserEngineAdapter {
  get capabilities(): EngineCapabilities {
    return {
      runtime: 'web-foundation',
      hostEnvironment: isTelegramMiniApp() ? 'telegram-mini-app' : 'web',
      supportsArbitraryFrameEmbedding: false,
      supportsFullWebRendering: false,
      supportsCrossOriginJsExecution: false,
      supportsNativeCookiesAndAuth: false,
      supportsPersistentNativeSessions: false,
      supportsNetworkAdInterception: false,
      supportsProxyTunnelRouting: false,
      supportsDownloadInterception: false,
      supportsUserAgentSpoofing: false,
    };
  }

  resolveNavigationTarget(rawInput: string, engine: SearchEngineId) {
    const parsed = resolveAddressInput(rawInput, engine);
    return {
      url: parsed.resolvedUrl,
      title: parsed.displayTitle,
      isInternal: parsed.kind === 'internal',
      engineUsed: parsed.engineUsed,
    };
  }

  assessFrameCompatibility(url: string): FrameCompatibilityAssessment {
    if (url.startsWith('zero://')) {
      return {
        status: 'internal',
        host: url,
        resolutionStrategy: 'internal',
        allowsInlineFrame: false,
      };
    }

    try {
      const parsed = new URL(url);
      const hostname = parsed.hostname.toLowerCase();

      const officialEmbed = resolveOfficialEmbedEndpoint(parsed);
      if (officialEmbed) {
        return {
          status: 'embeddable',
          host: hostname,
          resolutionStrategy: 'official-embed-endpoint',
          frameSrcUrl: officialEmbed.frameSrcUrl,
          endpointNote: officialEmbed.endpointNote,
          allowsInlineFrame: true,
        };
      }

      for (const rule of VERIFIED_RESTRICTED_HOSTS) {
        if (rule.pattern.test(hostname)) {
          if (rule.allowPathPattern && rule.allowPathPattern.test(parsed.pathname)) {
            return {
              status: 'embeddable',
              host: hostname,
              resolutionStrategy: 'direct-iframe',
              frameSrcUrl: parsed.toString(),
              allowsInlineFrame: true,
            };
          }
          return {
            status: 'frame-blocked',
            host: hostname,
            resolutionStrategy: 'restricted',
            policyReason: rule.reason,
            allowsInlineFrame: false,
          };
        }
      }
      return {
        status: 'embeddable',
        host: hostname,
        resolutionStrategy: 'direct-iframe',
        frameSrcUrl: parsed.toString(),
        allowsInlineFrame: true,
      };
    } catch {
      return {
        status: 'frame-blocked',
        host: url,
        resolutionStrategy: 'restricted',
        policyReason: 'Invalid URL',
        allowsInlineFrame: false,
      };
    }
  }

  evaluateCompatibility(url: string): BrowserTab['compatibilityStatus'] {
    return this.assessFrameCompatibility(url).status;
  }

  /**
   * Handles navigation policy for links ZERO can inspect (internal routes, ZERO UI links,
   * and same-origin frame documents), keeping target="_blank" and new-window requests
   * inside ZERO tabs instead of launching an external browser.
   */
  decidePolicyForLink(input: NavigationActionInput): NavigationPolicyDecision {
    const rawUrl = input.url.trim();
    if (/^(javascript|data|vbscript):/i.test(rawUrl)) {
      return { action: 'block-unsafe-scheme', reason: 'Unsupported or unsafe URI scheme' };
    }

    if (rawUrl.startsWith('#')) {
      return { action: 'same-page-anchor', hash: rawUrl };
    }

    try {
      const base = input.currentUrl.startsWith('http') ? input.currentUrl : 'https://zero.internal/';
      const resolved = new URL(rawUrl, base);

      if (input.currentUrl.startsWith('http')) {
        const current = new URL(input.currentUrl);
        if (
          resolved.origin === current.origin &&
          resolved.pathname === current.pathname &&
          resolved.search === current.search &&
          resolved.hash
        ) {
          return { action: 'same-page-anchor', hash: resolved.hash };
        }
      }

      const targetNormalized = (input.target ?? '').toLowerCase();
      if (input.isNewWindowRequest || targetNormalized === '_blank' || input.openLinksInNewTab) {
        return { action: 'open-in-new-zero-tab', url: resolved.toString() };
      }

      return { action: 'allow-in-current-tab', url: resolved.toString() };
    } catch {
      return { action: 'block-unsafe-scheme', reason: 'Malformed navigation URL' };
    }
  }
}

export const webBrowserEngine = new WebFoundationEngine();

export interface RemoteBrowserEngineConfig {
  endpointUrl?: string;
  transport?: 'webrtc' | 'websocket';
}

/**
 * Architectural adapter contract for a future remote Chromium rendering backend.
 * Keeps WebFoundationEngine intact while enabling full rendering for frame-restricted
 * sites once remote browser infrastructure is connected. Unconfigured by default.
 */
export class RemoteBrowserEngine implements BrowserEngineAdapter {
  private readonly config: RemoteBrowserEngineConfig;

  constructor(config: RemoteBrowserEngineConfig = {}) {
    this.config = config;
  }

  get isConfigured(): boolean {
    return typeof this.config.endpointUrl === 'string' && this.config.endpointUrl.trim().length > 0;
  }

  get capabilities(): EngineCapabilities {
    const configured = this.isConfigured;
    return {
      runtime: 'remote-chromium',
      hostEnvironment: isTelegramMiniApp() ? 'telegram-mini-app' : 'web',
      supportsArbitraryFrameEmbedding: configured,
      supportsFullWebRendering: configured,
      supportsCrossOriginJsExecution: configured,
      supportsNativeCookiesAndAuth: configured,
      supportsPersistentNativeSessions: configured,
      supportsNetworkAdInterception: configured,
      supportsProxyTunnelRouting: configured,
      supportsDownloadInterception: configured,
      supportsUserAgentSpoofing: configured,
    };
  }

  resolveNavigationTarget(rawInput: string, engine: SearchEngineId) {
    return webBrowserEngine.resolveNavigationTarget(rawInput, engine);
  }

  assessFrameCompatibility(url: string): FrameCompatibilityAssessment {
    if (url.startsWith('zero://')) {
      return {
        status: 'internal',
        host: url,
        resolutionStrategy: 'internal',
        allowsInlineFrame: false,
      };
    }
    if (!this.isConfigured) {
      return {
        status: 'frame-blocked',
        host: formatHostLabel(url),
        resolutionStrategy: 'restricted',
        policyReason: 'RemoteBrowserEngine endpoint is not configured',
        allowsInlineFrame: false,
      };
    }
    return {
      status: 'embeddable',
      host: formatHostLabel(url),
      resolutionStrategy: 'direct-iframe',
      frameSrcUrl: url,
      allowsInlineFrame: true,
    };
  }

  evaluateCompatibility(url: string): BrowserTab['compatibilityStatus'] {
    return this.assessFrameCompatibility(url).status;
  }

  decidePolicyForLink(input: NavigationActionInput): NavigationPolicyDecision {
    return webBrowserEngine.decidePolicyForLink(input);
  }
}

export const remoteBrowserEngine = new RemoteBrowserEngine();

export function buildWKWebViewConfig(settings: ZeroSettings): WKWebViewEngineConfig {
  return {
    allowsBackForwardNavigationGestures: true,
    javaScriptEnabled: true,
    viewportMode: settings.viewportModePreference,
    cookiePolicy: settings.cookiePolicy,
    contentBlockingRulesEnabled: getActiveShieldCount(settings) > 0,
    persistentDataStore: !settings.privateBrowsingDefault,
    downloadDelegateEnabled: true,
  };
}

export function extractSearchQueryFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (
      (host.includes('google.') && parsed.pathname === '/search') ||
      host.includes('duckduckgo.com') ||
      (host.includes('bing.com') && parsed.pathname === '/search')
    ) {
      return parsed.searchParams.get('q');
    }
    return null;
  } catch {
    return null;
  }
}

export function buildEmbeddableSearchUrl(query: string): string {
  return SEARCH_ENGINES.bing.searchUrlTemplate.replace('{query}', encodeURIComponent(query));
}

export function createBrowserTab(options?: {
  id?: string;
  url?: string;
  title?: string;
  isPrivate?: boolean;
}): BrowserTab {
  const url = options?.url ?? 'zero://start';
  const isInternal = url.startsWith('zero://');
  return {
    id: options?.id ?? `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: options?.title ?? (isInternal ? 'New Tab' : formatHostLabel(url)),
    url,
    favicon: getFaviconUrl(url),
    backStack: [],
    forwardStack: [],
    isLoading: false,
    isPrivate: options?.isPrivate ?? false,
    lastVisitedAt: Date.now(),
    compatibilityStatus: webBrowserEngine.evaluateCompatibility(url),
  };
}

export function navigateTabState(
  tab: BrowserTab,
  targetUrl: string,
  targetTitle: string
): BrowserTab {
  const pushCurrent = tab.url && tab.url !== targetUrl;
  const compatibilityStatus = webBrowserEngine.evaluateCompatibility(targetUrl);
  return {
    ...tab,
    url: targetUrl,
    title: targetTitle,
    favicon: getFaviconUrl(targetUrl),
    backStack: pushCurrent ? [...tab.backStack, tab.url] : tab.backStack,
    forwardStack: [],
    isLoading: compatibilityStatus === 'embeddable',
    lastVisitedAt: Date.now(),
    compatibilityStatus,
  };
}

export function goBackTabState(tab: BrowserTab): BrowserTab {
  if (tab.backStack.length === 0) return tab;
  const previousUrl = tab.backStack[tab.backStack.length - 1];
  const nextBackStack = tab.backStack.slice(0, -1);
  const compatibilityStatus = webBrowserEngine.evaluateCompatibility(previousUrl);
  return {
    ...tab,
    url: previousUrl,
    title: previousUrl.startsWith('zero://') ? 'ZERO Workspace' : formatHostLabel(previousUrl),
    favicon: getFaviconUrl(previousUrl),
    backStack: nextBackStack,
    forwardStack: [tab.url, ...tab.forwardStack],
    isLoading: compatibilityStatus === 'embeddable',
    lastVisitedAt: Date.now(),
    compatibilityStatus,
  };
}

export function goForwardTabState(tab: BrowserTab): BrowserTab {
  if (tab.forwardStack.length === 0) return tab;
  const nextUrl = tab.forwardStack[0];
  const nextForwardStack = tab.forwardStack.slice(1);
  const compatibilityStatus = webBrowserEngine.evaluateCompatibility(nextUrl);
  return {
    ...tab,
    url: nextUrl,
    title: nextUrl.startsWith('zero://') ? 'ZERO Workspace' : formatHostLabel(nextUrl),
    favicon: getFaviconUrl(nextUrl),
    backStack: [...tab.backStack, tab.url],
    forwardStack: nextForwardStack,
    isLoading: compatibilityStatus === 'embeddable',
    lastVisitedAt: Date.now(),
    compatibilityStatus,
  };
}

export function closeTabInList(
  tabs: BrowserTab[],
  closingId: string,
  activeTabId: string
): { tabs: BrowserTab[]; nextActiveTabId: string } {
  const idx = tabs.findIndex((t) => t.id === closingId);
  if (idx === -1) {
    return { tabs, nextActiveTabId: activeTabId };
  }
  const remaining = tabs.filter((t) => t.id !== closingId);
  if (remaining.length === 0) {
    const fresh = createBrowserTab({ url: 'zero://start', title: 'New Tab' });
    return { tabs: [fresh], nextActiveTabId: fresh.id };
  }
  if (activeTabId !== closingId) {
    return { tabs: remaining, nextActiveTabId: activeTabId };
  }
  const nextIndex = Math.min(idx, remaining.length - 1);
  return { tabs: remaining, nextActiveTabId: remaining[nextIndex].id };
}

export function filterPersistableTabs(tabs: BrowserTab[]): BrowserTab[] {
  return tabs.filter((t) => !t.isPrivate);
}

export function closeAllPrivateTabsInList(
  tabs: BrowserTab[],
  activeTabId: string
): { tabs: BrowserTab[]; nextActiveTabId: string } {
  const standardTabs = tabs.filter((t) => !t.isPrivate);
  if (standardTabs.length === 0) {
    const fresh = createBrowserTab({ url: 'zero://start', title: 'New Tab', isPrivate: false });
    return { tabs: [fresh], nextActiveTabId: fresh.id };
  }
  const activeStillExists = standardTabs.some((t) => t.id === activeTabId);
  return {
    tabs: standardTabs,
    nextActiveTabId: activeStillExists ? activeTabId : standardTabs[0].id,
  };
}

export function getActiveShieldCount(settings: ZeroSettings): number {
  return [
    settings.adBlockingEnabled,
    settings.popupProtectionEnabled,
    settings.trackerProtectionEnabled,
    settings.redirectProtectionEnabled,
  ].filter(Boolean).length;
}
