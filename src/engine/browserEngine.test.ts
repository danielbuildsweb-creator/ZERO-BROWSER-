import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEmbeddableSearchUrl,
  buildWKWebViewConfig,
  closeAllPrivateTabsInList,
  closeTabInList,
  createBrowserTab,
  extractSearchQueryFromUrl,
  filterPersistableTabs,
  getActiveShieldCount,
  goBackTabState,
  goForwardTabState,
  navigateTabState,
  remoteBrowserEngine,
  RemoteBrowserEngine,
  webBrowserEngine,
} from './browserEngine';
import { DEFAULT_SETTINGS } from '../storage/zeroDb';

test('tab navigation maintains accurate back and forward stacks', () => {
  let tab = createBrowserTab({ id: 't1', url: 'zero://start', title: 'New Tab' });
  tab = navigateTabState(tab, 'https://www.wikipedia.org', 'wikipedia.org');
  tab = navigateTabState(tab, 'https://www.bing.com/search?q=zero', 'zero · Bing');

  assert.equal(tab.url, 'https://www.bing.com/search?q=zero');
  assert.deepEqual(tab.backStack, ['zero://start', 'https://www.wikipedia.org']);
  assert.deepEqual(tab.forwardStack, []);

  tab = goBackTabState(tab);
  assert.equal(tab.url, 'https://www.wikipedia.org');
  assert.deepEqual(tab.forwardStack, ['https://www.bing.com/search?q=zero']);

  tab = goForwardTabState(tab);
  assert.equal(tab.url, 'https://www.bing.com/search?q=zero');
  assert.deepEqual(tab.backStack, ['zero://start', 'https://www.wikipedia.org']);
});

test('closeTabInList creates a fresh tab if closing the last tab', () => {
  const only = createBrowserTab({ id: 'only-1', url: 'https://x.com', title: 'x.com' });
  const result = closeTabInList([only], 'only-1', 'only-1');
  assert.equal(result.tabs.length, 1);
  assert.notEqual(result.tabs[0].id, 'only-1');
  assert.equal(result.tabs[0].url, 'zero://start');
  assert.equal(result.nextActiveTabId, result.tabs[0].id);
});

test('webBrowserEngine classifies embeddable endpoints, official iframe endpoints, and restricted domains accurately', () => {
  assert.equal(webBrowserEngine.capabilities.runtime, 'web-foundation');
  assert.equal(webBrowserEngine.capabilities.supportsFullWebRendering, false);
  assert.equal(webBrowserEngine.evaluateCompatibility('zero://engine'), 'internal');

  // Direct embeddable destinations
  assert.equal(webBrowserEngine.evaluateCompatibility('https://www.wikipedia.org/'), 'embeddable');
  assert.equal(webBrowserEngine.evaluateCompatibility('https://www.bing.com/search?q=zero'), 'embeddable');

  // Official embed endpoints preserve original URL while supplying iframe-capable endpoint
  const googleHome = webBrowserEngine.assessFrameCompatibility('https://www.google.com/');
  assert.equal(googleHome.status, 'embeddable');
  assert.equal(googleHome.resolutionStrategy, 'official-embed-endpoint');
  assert.equal(googleHome.frameSrcUrl, 'https://www.google.com/webhp?igu=1');

  const googleSearch = webBrowserEngine.assessFrameCompatibility('https://www.google.com/search?q=Hello%20World');
  assert.equal(googleSearch.status, 'embeddable');
  assert.equal(googleSearch.resolutionStrategy, 'official-embed-endpoint');
  assert.equal(googleSearch.frameSrcUrl, 'https://www.google.com/search?q=Hello+World&igu=1');

  const ytVideo = webBrowserEngine.assessFrameCompatibility('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(ytVideo.status, 'embeddable');
  assert.equal(ytVideo.frameSrcUrl, 'https://www.youtube.com/embed/dQw4w9WgXcQ');

  // Restricted destinations that genuinely enforce X-Frame-Options / CSP frame-ancestors
  assert.equal(webBrowserEngine.evaluateCompatibility('https://www.youtube.com/'), 'frame-blocked');
  assert.equal(webBrowserEngine.evaluateCompatibility('https://www.facebook.com/'), 'frame-blocked');
  assert.equal(webBrowserEngine.evaluateCompatibility('https://www.bing.com/'), 'frame-blocked');
  assert.equal(webBrowserEngine.evaluateCompatibility('https://www.reddit.com/'), 'frame-blocked');
  assert.equal(webBrowserEngine.evaluateCompatibility('https://www.linkedin.com/'), 'frame-blocked');
  assert.equal(webBrowserEngine.evaluateCompatibility('https://x.com/'), 'frame-blocked');
  assert.equal(webBrowserEngine.evaluateCompatibility('https://duckduckgo.com/?q=Hello%20World'), 'frame-blocked');
});

test('decidePolicyForLink handles normal links, hashes, target=_blank, and unsafe schemes inside ZERO', () => {
  assert.deepEqual(
    webBrowserEngine.decidePolicyForLink({
      url: '/wiki/Zero',
      currentUrl: 'https://en.wikipedia.org/wiki/Main_Page',
    }),
    { action: 'allow-in-current-tab', url: 'https://en.wikipedia.org/wiki/Zero' }
  );

  assert.deepEqual(
    webBrowserEngine.decidePolicyForLink({
      url: '#references',
      currentUrl: 'https://en.wikipedia.org/wiki/Main_Page',
    }),
    { action: 'same-page-anchor', hash: '#references' }
  );

  assert.deepEqual(
    webBrowserEngine.decidePolicyForLink({
      url: 'https://www.wikipedia.org/',
      currentUrl: 'https://example.com/',
      target: '_blank',
    }),
    { action: 'open-in-new-zero-tab', url: 'https://www.wikipedia.org/' }
  );

  const unsafe = webBrowserEngine.decidePolicyForLink({
    url: 'javascript:alert(1)',
    currentUrl: 'https://example.com/',
  });
  assert.equal(unsafe.action, 'block-unsafe-scheme');
});

test('buildWKWebViewConfig maps ZERO settings to native WKWebView config contract', () => {
  const cfg = buildWKWebViewConfig({
    ...DEFAULT_SETTINGS,
    viewportModePreference: 'desktop',
    privateBrowsingDefault: true,
    cookiePolicy: 'strict',
  });
  assert.equal(cfg.viewportMode, 'desktop');
  assert.equal(cfg.persistentDataStore, false);
  assert.equal(cfg.cookiePolicy, 'strict');
  assert.equal(cfg.contentBlockingRulesEnabled, true);
  assert.equal(cfg.downloadDelegateEnabled, true);
});

test('extractSearchQueryFromUrl and buildEmbeddableSearchUrl support in-app Bing fallback', () => {
  const googleSearch = 'https://www.google.com/search?q=zero+browser';
  const query = extractSearchQueryFromUrl(googleSearch);
  assert.equal(query, 'zero browser');
  assert.equal(buildEmbeddableSearchUrl(query!), 'https://www.bing.com/search?q=zero%20browser');
  assert.equal(extractSearchQueryFromUrl('https://www.wikipedia.org'), null);
});

test('getActiveShieldCount counts enabled protection layers', () => {
  assert.equal(getActiveShieldCount(DEFAULT_SETTINGS), 4);
  assert.equal(
    getActiveShieldCount({
      ...DEFAULT_SETTINGS,
      adBlockingEnabled: false,
      popupProtectionEnabled: false,
    }),
    2
  );
});

test('filterPersistableTabs and closeAllPrivateTabsInList enforce strict private tab isolation', () => {
  const std = createBrowserTab({ id: 'std-1', url: 'https://www.wikipedia.org', title: 'Wikipedia', isPrivate: false });
  const priv1 = createBrowserTab({ id: 'priv-1', url: 'https://www.reddit.com', title: 'Reddit', isPrivate: true });
  const priv2 = createBrowserTab({ id: 'priv-2', url: 'zero://start', title: 'Private Tab', isPrivate: true });

  assert.deepEqual(filterPersistableTabs([std, priv1, priv2]).map((t) => t.id), ['std-1']);

  const clearedWithStd = closeAllPrivateTabsInList([std, priv1, priv2], 'priv-1');
  assert.deepEqual(clearedWithStd.tabs.map((t) => t.id), ['std-1']);
  assert.equal(clearedWithStd.nextActiveTabId, 'std-1');

  const clearedOnlyPrivate = closeAllPrivateTabsInList([priv1, priv2], 'priv-2');
  assert.equal(clearedOnlyPrivate.tabs.length, 1);
  assert.equal(clearedOnlyPrivate.tabs[0].isPrivate, false);
  assert.equal(clearedOnlyPrivate.tabs[0].url, 'zero://start');
  assert.equal(clearedOnlyPrivate.nextActiveTabId, clearedOnlyPrivate.tabs[0].id);
});

test('RemoteBrowserEngine remains honestly unconfigured unless a remote endpoint is provided', () => {
  assert.equal(remoteBrowserEngine.isConfigured, false);
  assert.equal(remoteBrowserEngine.capabilities.runtime, 'remote-chromium');
  assert.equal(remoteBrowserEngine.capabilities.supportsFullWebRendering, false);
  assert.equal(remoteBrowserEngine.evaluateCompatibility('https://www.reddit.com/'), 'frame-blocked');

  const configured = new RemoteBrowserEngine({ endpointUrl: 'https://remote.example.invalid' });
  assert.equal(configured.isConfigured, true);
  assert.equal(configured.capabilities.supportsFullWebRendering, true);
  assert.equal(configured.evaluateCompatibility('https://www.reddit.com/'), 'embeddable');
});
