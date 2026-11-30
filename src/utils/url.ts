import { RegionOption, SearchEngineId, SearchEngineOption } from '../types/browser';

export const SEARCH_ENGINES: Record<SearchEngineId, SearchEngineOption> = {
  google: {
    id: 'google',
    name: 'Google',
    searchUrlTemplate: 'https://www.google.com/search?q={query}',
    homeUrl: 'https://www.google.com',
  },
  bing: {
    id: 'bing',
    name: 'Bing',
    searchUrlTemplate: 'https://www.bing.com/search?q={query}',
    homeUrl: 'https://www.bing.com',
  },
  duckduckgo: {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    searchUrlTemplate: 'https://duckduckgo.com/?q={query}',
    homeUrl: 'https://duckduckgo.com',
  },
};

export const INITIAL_REGIONS: RegionOption[] = [
  { code: 'US', name: 'United States', cityHint: 'New York · Ashburn', endpointStatus: 'unconfigured' },
  { code: 'GB', name: 'United Kingdom', cityHint: 'London', endpointStatus: 'unconfigured' },
  { code: 'CA', name: 'Canada', cityHint: 'Toronto', endpointStatus: 'unconfigured' },
  { code: 'DE', name: 'Germany', cityHint: 'Frankfurt', endpointStatus: 'unconfigured' },
  { code: 'FR', name: 'France', cityHint: 'Paris', endpointStatus: 'unconfigured' },
  { code: 'NL', name: 'Netherlands', cityHint: 'Amsterdam', endpointStatus: 'unconfigured' },
  { code: 'NG', name: 'Nigeria', cityHint: 'Lagos', endpointStatus: 'unconfigured' },
  { code: 'JP', name: 'Japan', cityHint: 'Tokyo', endpointStatus: 'unconfigured' },
  { code: 'SG', name: 'Singapore', cityHint: 'Singapore', endpointStatus: 'unconfigured' },
];

export interface ParsedInputResult {
  kind: 'internal' | 'url' | 'search';
  resolvedUrl: string;
  displayTitle: string;
  engineUsed?: SearchEngineId;
}

const DOMAIN_LIKE_REGEX = /^(localhost(:\d+)?|(\d{1,3}\.){3}\d{1,3}(:\d+)?|([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,})(:\d+)?(\/.*)?$/;

/**
 * Resolves raw omnibox text into either an internal zero:// route, a normalized URL,
 * or a formatted search engine URL.
 */
export function resolveAddressInput(rawInput: string, engine: SearchEngineId): ParsedInputResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      kind: 'internal',
      resolvedUrl: 'zero://start',
      displayTitle: 'New Tab',
    };
  }

  if (/^zero:\/\/[a-z0-9-]+$/i.test(trimmed)) {
    const slug = trimmed.replace(/^zero:\/\//i, '').toLowerCase();
    const titleMap: Record<string, string> = {
      start: 'New Tab',
      engine: 'ZERO Engine Architecture',
      privacy: 'ZERO Privacy Shield Spec',
    };
    return {
      kind: 'internal',
      resolvedUrl: `zero://${slug}`,
      displayTitle: titleMap[slug] ?? `ZERO · ${slug}`,
    };
  }

  // Block dangerous schemes
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return {
      kind: 'search',
      resolvedUrl: SEARCH_ENGINES[engine].searchUrlTemplate.replace('{query}', encodeURIComponent(trimmed)),
      displayTitle: `${trimmed} · ${SEARCH_ENGINES[engine].name}`,
      engineUsed: engine,
    };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return {
        kind: 'url',
        resolvedUrl: parsed.toString(),
        displayTitle: formatHostLabel(parsed.toString()),
      };
    } catch {
      // Fall through to search
    }
  }

  if (!trimmed.includes(' ') && DOMAIN_LIKE_REGEX.test(trimmed)) {
    const protocol = /^(localhost|127\.0\.0\.1)/i.test(trimmed) ? 'http://' : 'https://';
    const candidate = `${protocol}${trimmed}`;
    try {
      const parsed = new URL(candidate);
      return {
        kind: 'url',
        resolvedUrl: parsed.toString(),
        displayTitle: formatHostLabel(parsed.toString()),
      };
    } catch {
      // Fall through to search
    }
  }

  return {
    kind: 'search',
    resolvedUrl: SEARCH_ENGINES[engine].searchUrlTemplate.replace('{query}', encodeURIComponent(trimmed)),
    displayTitle: `${trimmed} · ${SEARCH_ENGINES[engine].name}`,
    engineUsed: engine,
  };
}

export function formatHostLabel(url: string): string {
  if (url.startsWith('zero://')) {
    return url;
  }
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '') || url;
  } catch {
    return url;
  }
}

export function getFaviconUrl(url: string): string | undefined {
  if (!url || url.startsWith('zero://')) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=64`;
  } catch {
    return undefined;
  }
}

export function isValidHttpUrl(input: string): { valid: boolean; normalized: string } {
  const trimmed = input.trim();
  if (!trimmed) return { valid: false, normalized: '' };
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, normalized: '' };
    }
    if (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost') {
      return { valid: false, normalized: '' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, normalized: '' };
  }
}

export function formatRelativeTime(timestamp: number, now: number = Date.now()): string {
  const diffSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatTimestampTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export interface LocalSearchSuggestion {
  id: string;
  title: string;
  url: string;
  source: 'shortcut' | 'bookmark' | 'history';
}

/**
 * Generates deduplicated, lightweight local suggestions strictly from user's
 * Quick Access shortcuts, bookmarks, and non-private browsing history.
 */
export function getLocalSearchSuggestions(
  rawQuery: string,
  shortcuts: Array<{ id: string; title: string; url: string }>,
  bookmarks: Array<{ id: string; title: string; url: string }>,
  history: Array<{ id: string; title: string; url: string }>,
  limit: number = 5
): LocalSearchSuggestion[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  const seenUrls = new Set<string>();
  const results: LocalSearchSuggestion[] = [];

  const pushIfMatch = (
    item: { id: string; title: string; url: string },
    source: LocalSearchSuggestion['source']
  ) => {
    if (results.length >= limit) return;
    const normalizedUrl = item.url.toLowerCase();
    if (seenUrls.has(normalizedUrl)) return;
    if (
      item.title.toLowerCase().includes(q) ||
      formatHostLabel(item.url).toLowerCase().includes(q) ||
      normalizedUrl.includes(q)
    ) {
      seenUrls.add(normalizedUrl);
      results.push({ id: item.id, title: item.title, url: item.url, source });
    }
  };

  for (const s of shortcuts) pushIfMatch(s, 'shortcut');
  for (const b of bookmarks) pushIfMatch(b, 'bookmark');
  for (const h of history) pushIfMatch(h, 'history');

  return results;
}
