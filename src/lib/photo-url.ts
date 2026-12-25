// Photos are stored inline in the database. Listings carry these short URLs instead, and saves
// swap any URL that comes back for the stored photo it stands for.
export type PhotoKind = 'products' | 'categories';
const PATTERN = /^\/photo\/(?:products|categories)\/[^/]+\/(\d+)\?v=(\d+)$/;

export function photoUrl(kind: PhotoKind, id: string, index: number, updatedAt: Date | string): string {
  return `/photo/${kind}/${encodeURIComponent(id)}/${index}?v=${new Date(updatedAt).getTime()}`;
}

declare const __VERCEL_IMAGES__: boolean | undefined;

// Phone-sized copy for display. Never store or save this URL: saves expect the plain photo URL.
export function displayPhoto(src: string, width: 640 | 1200): string {
  const resizable = typeof __VERCEL_IMAGES__ !== 'undefined' && __VERCEL_IMAGES__ && src.startsWith('/photo/');
  return resizable ? `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=80` : src;
}

export function restorePhotos(incoming: string[], stored: string[], updatedAt: Date | string | undefined): string[] {
  return incoming.map(image => {
    if (!image.startsWith('/photo/')) return image;
    const match = image.match(PATTERN);
    const original = match ? stored[Number(match[1])] : undefined;
    // The version check stops an out-of-date admin tab from saving the wrong photo by position.
    if (!match || !original || !updatedAt || Number(match[2]) !== new Date(updatedAt).getTime()) throw new Error('This item was changed elsewhere. Reload the page and try again.');
    return original;
  });
}
