import { describe, expect, it } from 'vitest';
import { photoUrl, restorePhotos } from '@/lib/photo-url';

const at = new Date('2026-11-28T10:03:25.382Z');
const stored = ['data:a', 'data:b'];
const url = (i: number) => photoUrl('products', 'foam', i, at);

describe('photo urls', () => {
  it('puts stored photos back, keeping new uploads and the chosen order', () => { expect(restorePhotos([url(1), 'data:new', url(0)], stored, at)).toEqual(['data:b', 'data:new', 'data:a']); });
  it('refuses to save from an out-of-date tab', () => { expect(() => restorePhotos([url(0)], stored, new Date(at.getTime() + 1))).toThrow(/Reload/); });
  it('refuses a photo that no longer exists', () => { expect(() => restorePhotos([url(5)], stored, at)).toThrow(/Reload/); });
  it('escapes names with spaces', () => { expect(photoUrl('categories', 'Sofa Legs', 0, at)).toContain('/Sofa%20Legs/0?v='); });
});
