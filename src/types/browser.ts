export type NavScreen = 'home' | 'browser' | 'tabs' | 'bookmarks' | 'settings';

export type SearchEngineId = 'google' | 'bing' | 'duckduckgo';

export interface SearchEngineOption {
  id: SearchEngineId;
  name: string;
  searchUrlTemplate: string;
  homeUrl: string;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  backStack: string[];
  forwardStack: string[];
  isLoading: boolean;
  isPrivate: boolean;
  lastVisitedAt: number;
  compatibilityStatus: 'internal' | 'embeddable' | 'frame-blocked' | 'load-error';
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  folder: string;
  favicon?: string;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
  searchEngineUsed?: SearchEngineId;
}

export interface QuickAccessShortcut {
  id: string;
  title: string;
  url: string;
  iconKey?: string;
  createdAt: number;
}

export type RegionCode = 'US' | 'GB' | 'CA' | 'DE' | 'FR' | 'NL' | 'NG' | 'JP' | 'SG';

export interface RegionOption {
  code: RegionCode;
  name: string;
  cityHint: string;
  endpointStatus: 'unconfigured';
}

export type ConnectionMode = 'direct' | 'regional-proxy' | 'split-routing';

export type ProxyProtocol = 'HTTPS' | 'SOCKS5';

export interface ProxyConfiguration {
  host: string;
  port: string;
  protocol: ProxyProtocol;
  requiresAuth: boolean;
  username: string;
  updatedAt: number | null;
}

export interface ZeroSettings {
  defaultSearchEngine: SearchEngineId;
  showQuickAccessOnHome: boolean;
  showRecentActivityOnHome: boolean;
  showBookmarksOnHome: boolean;
  appearanceContrast: 'obsidian' | 'midnight';
  viewportModePreference: 'mobile' | 'desktop';
  privateBrowsingDefault: boolean;
  cookiePolicy: 'standard' | 'block-third-party' | 'strict';
  adBlockingEnabled: boolean;
  popupProtectionEnabled: boolean;
  trackerProtectionEnabled: boolean;
  redirectProtectionEnabled: boolean;
  openLinksInNewTab: boolean;
  preserveTabsAcrossSessions: boolean;
  downloadBehavior: 'ask' | 'auto';
  sitePermissions: {
    camera: 'ask' | 'deny';
    microphone: 'ask' | 'deny';
    location: 'ask' | 'deny';
  };
  connectionMode: ConnectionMode;
  selectedRegion: RegionCode;
  proxyConfig: ProxyConfiguration;
}
