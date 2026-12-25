// Photos are stored inline in the database. Listings carry these short URLs instead, and saves
// swap any URL that comes back for the stored photo it stands for.
export type PhotoKind = 'products' | 'categories';
const PATTERN = /^\/photo\/(?:products|categories)\/[^/]+\/(\d+)\?v=(\d+)$/;

export function photoUrl(kind: PhotoKind, id: string, index: number, updatedAt: Date | string): string {
  return `/photo/${kind}/${encodeURIComponent(id)}/${index}?v=${new Date(updatedAt).getTime()}`;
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
