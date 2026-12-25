// Vercel rejects requests over 4.5 MB, so uploads must be shrunk in the browser before saving.
const MAX_SIDE = 1200;
export type CropArea = { x: number; y: number; width: number; height: number };

function encode(source: CanvasImageSource, area: CropArea, turn = false): string {
  const scale = Math.min(1, MAX_SIDE / Math.max(area.width, area.height));
  const width = Math.max(1, Math.round(area.width * scale)), height = Math.max(1, Math.round(area.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = turn ? height : width;
  canvas.height = turn ? width : height;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (turn) { context.translate(height, 0); context.rotate(Math.PI / 2); }
  context.drawImage(source, area.x, area.y, area.width, area.height, 0, 0, width, height);
  const webp = canvas.toDataURL('image/webp', 0.82);
  // Safari cannot encode WebP and silently returns a large PNG instead.
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82);
}

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

async function shrink(blob: Blob): Promise<string> {
  const url = URL.createObjectURL(blob);
  try {
    // An <img> copes with 50 MP camera photos that run a phone out of memory as a bitmap.
    const image = await loadImage(url);
    return encode(image, { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight });
  } finally { URL.revokeObjectURL(url); }
}

// Samsung phones and iPhones can save photos as HEIC, often under a .jpg name, so look inside.
export function isHeic(head: Uint8Array): boolean {
  const text = String.fromCharCode(...head.slice(4, 12));
  return text.startsWith('ftyp') && /hei|hev|mif1|msf1/.test(text.slice(4));
}

export async function compressImage(file: File): Promise<string> {
  // Copy the bytes at once: Android can withdraw access to a gallery or camera file.
  const bytes = await file.arrayBuffer().catch(() => { throw new Error('The phone did not hand over this photo. If it is only in the cloud, download it first.'); });
  if (!bytes.byteLength) throw new Error('This photo is empty. Take it again.');
  let blob = new Blob([bytes], { type: file.type });
  if (isHeic(new Uint8Array(bytes, 0, Math.min(12, bytes.byteLength)))) {
    try { return await shrink(blob); } catch { /* This browser cannot show HEIC, so convert it. */ }
    const { heicTo } = await import('heic-to');
    blob = await heicTo({ blob: new Blob([bytes], { type: 'image/heic' }), type: 'image/jpeg', quality: 0.9 });
  }
  return shrink(blob).catch(() => { throw new Error('This file is not a photo the app can open. Try a JPG or PNG.'); });
}

export async function cropImage(src: string, area: CropArea): Promise<string> { return encode(await loadImage(src), area); }
export async function turnImage(src: string): Promise<string> {
  const image = await loadImage(src);
  return encode(image, { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight }, true);
}
