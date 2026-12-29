export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export interface ImageFileLike {
  type: string;
  size: number;
}

/**
 * Validate a user-selected image before reading it into memory or storing it.
 * Returns an error message, or null when the file is acceptable.
 */
export function validateImageFile(file: ImageFileLike | null | undefined): string | null {
  if (!file) return 'No file selected.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return 'Please choose a JPEG, PNG, or WebP image.';
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return 'The selected image is empty.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'The selected image is larger than 10 MB.';
  }
  return null;
}
