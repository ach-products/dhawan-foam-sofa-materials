import { formatINR, primaryImage, type Product } from '@/lib/catalogue';
import { loadImage } from '@/lib/compress-image';
import { lineTotal, type Enquiry } from '@/lib/enquiry';
import { displayPhoto } from '@/lib/photo-url';
import { quantityLabel } from '@/lib/price-edit';

const W = 1080, PAD = 56, HEAD = 250, FOOT = 150;
const NAVY = '#004082', TEAL = '#44C1BD', INK = '#12263d', MUTED = '#56677a';
const font = (weight: number, size: number, heading = false) => `${weight} ${size}px ${heading ? 'Manrope, ' : ''}"DM Sans", sans-serif`;

function wrap(c: CanvasRenderingContext2D, text: string, width: number, most: number): string[] {
  const lines: string[] = [''];
  for (const word of text.split(/\s+/)) {
    const next = `${lines[lines.length - 1]} ${word}`.trim();
    if (c.measureText(next).width <= width || !lines[lines.length - 1]) lines[lines.length - 1] = next; else lines.push(word);
  }
  if (lines.length <= most) return lines;
  return [...lines.slice(0, most - 1), `${lines[most - 1]}…`];
}

// A picture of the enquiry to send on WhatsApp: each product with photo, brand, quantity and price.
export async function drawQuote(enquiry: Enquiry, products: Product[]): Promise<File> {
  await Promise.all([font(800, 40, true), font(700, 40, true), font(400, 30), font(600, 30)].map(f => document.fonts.load(f))).catch(() => undefined);
  // Past this many lines the picture would be too tall for some phones, so leave the photos out.
  const photos = enquiry.items.length <= 30;
  const ROW = photos ? 184 : 112;
  const rows = await Promise.all(enquiry.items.map(async line => {
    const product = products.find(p => p.slug === line.slug);
    const image = photos && product ? await loadImage(displayPhoto(primaryImage(product), 640)).catch(() => null) : null;
    return { line, name: line.name || product?.name || line.slug, brand: product?.type ?? '', image };
  }));
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = HEAD + rows.length * ROW + 130 + FOOT;
  const c = canvas.getContext('2d')!;
  const text = (value: string, x: number, y: number, style: string, color: string, align: CanvasTextAlign = 'left') => { c.font = style; c.fillStyle = color; c.textAlign = align; c.fillText(value, x, y); };
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, canvas.height);
  c.fillStyle = NAVY; c.fillRect(0, 0, W, 156);
  c.fillStyle = TEAL; c.fillRect(0, 156, W, 8);
  text('Dhawan', PAD, 82, font(800, 58, true), '#fff');
  text('Foam & Sofa Materials', PAD, 124, font(500, 28), '#cfe6ee');
  text('Estimate', W - PAD, 80, font(700, 42, true), '#fff', 'right');
  text(new Date(enquiry.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), W - PAD, 124, font(500, 28), '#cfe6ee', 'right');
  text(`For ${enquiry.name || enquiry.phone}`, PAD, 222, font(700, 34, true), INK);

  rows.forEach(({ line, name, brand, image }, i) => {
    const top = HEAD + i * ROW;
    c.fillStyle = '#d9e2ea'; c.fillRect(PAD, top, W - PAD * 2, 2);
    let x = PAD;
    if (photos) {
      c.save(); c.beginPath(); c.roundRect(PAD, top + 20, 144, 144, 12); c.clip();
      c.fillStyle = '#eef3f7'; c.fillRect(PAD, top + 20, 144, 144);
      if (image) { const side = Math.min(image.naturalWidth, image.naturalHeight); c.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, PAD, top + 20, 144, 144); }
      c.restore(); x += 172;
    }
    c.font = font(600, 30);
    const lines = wrap(c, name, W - PAD - 250 - x, photos ? 2 : 1);
    let y = top + 50;
    for (const l of lines) { text(l, x, y, font(600, 30), INK); y += 37; }
    if (photos && brand && !name.toLowerCase().includes(brand.toLowerCase())) { text(wrap(c, brand, 420, 1)[0]!, x, y, font(400, 25), MUTED); y += 34; }
    text(line.price ? `Rate ${line.price.replace(/\d+/, n => Number(n).toLocaleString('en-IN'))}` : 'Rate on call', x, y, font(400, 26), MUTED);
    text(quantityLabel(line.quantity, line.price), W - PAD, top + 50, font(700, 30), NAVY, 'right');
    if (line.price) text(formatINR(lineTotal(line)), W - PAD, top + 92, font(700, 34, true), INK, 'right');
  });

  const end = HEAD + rows.length * ROW;
  c.fillStyle = '#e6f6f5'; c.fillRect(0, end, W, 130);
  text('Total', PAD, end + 80, font(700, 38, true), INK);
  text(formatINR(enquiry.total), W - PAD, end + 84, font(800, 52, true), NAVY, 'right');
  text('Please confirm price and delivery with us before ordering.', PAD, end + 188, font(400, 26), MUTED);
  text('+91 96504 52530', PAD, end + 238, font(700, 34, true), NAVY);
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', 0.9));
  if (!blob) throw new Error('The picture could not be made on this phone.');
  return new File([blob], `dhawan-estimate-${(enquiry.name || enquiry.phone).replace(/[^\w]+/g, '-').toLowerCase()}.jpg`, { type: 'image/jpeg' });
}

// Android passes at most about 1 MB between apps, so the picture must stay well under that.
export async function quoteForApp(file: File, most = 220_000): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    for (const [scale, quality] of [[1, 0.85], [1, 0.7], [0.85, 0.7], [0.7, 0.65], [0.55, 0.6]] as const) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale); canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', quality).split(',')[1]!;
      if (data.length <= most) return data.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    throw new Error('This estimate is too long to send directly.');
  } finally { URL.revokeObjectURL(url); }
}
