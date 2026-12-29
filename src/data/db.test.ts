import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit, stripExif } from './db';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

function stubImage(behavior: 'load' | 'error') {
  class FakeImage {
    naturalWidth = 10;
    naturalHeight = 10;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_value: string) {
      queueMicrotask(() => {
        if (behavior === 'load') this.onload?.();
        else this.onerror?.();
      });
    }
  }
  vi.stubGlobal('Image', FakeImage);
}

describe('stripExif', () => {
  it('rejects instead of returning the original when decoding fails', async () => {
    stubImage('error');
    await expect(stripExif('data:image/jpeg;base64,original-with-gps')).rejects.toThrow(/metadata/);
  });

  it('rejects when the canvas context is unavailable', async () => {
    stubImage('load');
    vi.spyOn(document, 'createElement').mockReturnValue({
      width: 0,
      height: 0,
      getContext: () => null,
    } as unknown as HTMLCanvasElement);
    await expect(stripExif('data:image/jpeg;base64,original')).rejects.toThrow(/metadata/);
  });

  it('returns a re-encoded JPEG when canvas succeeds', async () => {
    stubImage('load');
    vi.spyOn(document, 'createElement').mockReturnValue({
      width: 0,
      height: 0,
      getContext: () => ({ drawImage: vi.fn() }),
      toDataURL: () => 'data:image/jpeg;base64,stripped',
    } as unknown as HTMLCanvasElement);
    await expect(stripExif('data:image/jpeg;base64,original')).resolves.toBe(
      'data:image/jpeg;base64,stripped',
    );
  });
});

describe('checkRateLimit', () => {
  it('allows attempts up to the limit and then blocks', () => {
    expect(checkRateLimit('test', 2, 60000).allowed).toBe(true);
    expect(checkRateLimit('test', 2, 60000).allowed).toBe(true);
    const blocked = checkRateLimit('test', 2, 60000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });

  it('forgets attempts outside the window', () => {
    localStorage.setItem('civiclens_ratelimit_old', JSON.stringify([Date.now() - 120000]));
    const result = checkRateLimit('old', 1, 60000);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(0);
  });
});
