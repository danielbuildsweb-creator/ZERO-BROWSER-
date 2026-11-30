import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatHostLabel,
  isValidHttpUrl,
  resolveAddressInput,
  INITIAL_REGIONS,
} from './url';

test('resolveAddressInput treats bare domain as https URL', () => {
  const result = resolveAddressInput('wikipedia.org/wiki/Zero', 'google');
  assert.equal(result.kind, 'url');
  assert.equal(result.resolvedUrl, 'https://wikipedia.org/wiki/Zero');
  assert.equal(result.displayTitle, 'wikipedia.org');
});

test('resolveAddressInput preserves explicit http/https URLs', () => {
  const result = resolveAddressInput('https://www.reddit.com/r/typescript', 'duckduckgo');
  assert.equal(result.kind, 'url');
  assert.equal(result.resolvedUrl, 'https://www.reddit.com/r/typescript');
  assert.equal(result.displayTitle, 'reddit.com');
});

test('resolveAddressInput converts search query with selected engine', () => {
  const ddg = resolveAddressInput('quantum computing roadmap', 'duckduckgo');
  assert.equal(ddg.kind, 'search');
  assert.equal(ddg.resolvedUrl, 'https://duckduckgo.com/?q=quantum%20computing%20roadmap');
  assert.equal(ddg.engineUsed, 'duckduckgo');

  const bing = resolveAddressInput('zero browser architecture', 'bing');
  assert.equal(bing.kind, 'search');
  assert.equal(bing.resolvedUrl, 'https://www.bing.com/search?q=zero%20browser%20architecture');
});

test('resolveAddressInput handles internal zero:// routes and neutralizes javascript: schemes', () => {
  const internal = resolveAddressInput('zero://engine', 'google');
  assert.equal(internal.kind, 'internal');
  assert.equal(internal.resolvedUrl, 'zero://engine');

  const xssAttempt = resolveAddressInput('javascript:alert(1)', 'google');
  assert.equal(xssAttempt.kind, 'search');
  assert.ok(xssAttempt.resolvedUrl.startsWith('https://www.google.com/search?q='));
});

test('isValidHttpUrl validates domain names properly', () => {
  assert.deepEqual(isValidHttpUrl('github.com'), { valid: true, normalized: 'https://github.com/' });
  assert.equal(isValidHttpUrl('not a url').valid, false);
  assert.equal(isValidHttpUrl('').valid, false);
});

test('formatHostLabel strips www prefix cleanly', () => {
  assert.equal(formatHostLabel('https://www.youtube.com/watch?v=123'), 'youtube.com');
  assert.equal(formatHostLabel('zero://privacy'), 'zero://privacy');
});

test('INITIAL_REGIONS contains all 9 required countries marked unconfigured', () => {
  const names = INITIAL_REGIONS.map((r) => r.name);
  assert.deepEqual(names, [
    'United States',
    'United Kingdom',
    'Canada',
    'Germany',
    'France',
    'Netherlands',
    'Nigeria',
    'Japan',
    'Singapore',
  ]);
  assert.ok(INITIAL_REGIONS.every((r) => r.endpointStatus === 'unconfigured'));
});
