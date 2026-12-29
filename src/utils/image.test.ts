import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES, validateImageFile } from './image';

describe('validateImageFile', () => {
  it('accepts JPEG, PNG, and WebP within the size limit', () => {
    expect(validateImageFile({ type: 'image/jpeg', size: 1024 })).toBeNull();
    expect(validateImageFile({ type: 'image/png', size: 1024 })).toBeNull();
    expect(validateImageFile({ type: 'image/webp', size: MAX_IMAGE_BYTES })).toBeNull();
  });

  it('rejects disallowed types including SVG and GIF', () => {
    expect(validateImageFile({ type: 'image/svg+xml', size: 100 })).toMatch(/JPEG/);
    expect(validateImageFile({ type: 'image/gif', size: 100 })).toMatch(/JPEG/);
  });

  it('rejects empty, oversized, and missing files', () => {
    expect(validateImageFile(null)).toMatch(/No file/);
    expect(validateImageFile({ type: 'image/jpeg', size: 0 })).toMatch(/empty/);
    expect(validateImageFile({ type: 'image/jpeg', size: MAX_IMAGE_BYTES + 1 })).toMatch(/10 MB/);
    expect(validateImageFile({ type: 'image/jpeg', size: Number.NaN })).toMatch(/empty/);
  });
});
