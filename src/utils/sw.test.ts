import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function loadSafeNotificationUrl() {
  const source = readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');
  const selfStub = {
    location: { origin: 'https://civiclens.example' },
    addEventListener: () => {},
  };
  const factory = new Function('self', `${source}\nreturn safeNotificationUrl;`);
  return factory(selfStub) as (value: unknown) => string;
}

describe('service worker notification URL sanitizer', () => {
  it('keeps same-origin relative paths', () => {
    const safe = loadSafeNotificationUrl();
    expect(safe('/issues/iss-1?tab=map')).toBe('/issues/iss-1?tab=map');
  });

  it('rejects external, protocol-relative, and non-string URLs', () => {
    const safe = loadSafeNotificationUrl();
    expect(safe('https://evil.example/phish')).toBe('/');
    expect(safe('//evil.example/phish')).toBe('/');
    expect(safe('javascript:alert(1)')).toBe('/');
    expect(safe(undefined)).toBe('/');
  });
});
