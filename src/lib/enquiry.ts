import { formatINR } from '@/lib/catalogue';
import { quantityLabel, splitPrice } from '@/lib/price-edit';

export const ENQUIRY_STATUSES = ['New', 'Called', 'Confirmed', 'Done', 'Cancelled'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
export type EnquiryLine = { slug: string; name: string; price: string; quantity: number };
export type Enquiry = { id: string; phone: string; name: string; message: string; status: EnquiryStatus; adminNote: string; items: EnquiryLine[]; total: number; createdAt: string };

export const NEXT_STEP: Partial<Record<EnquiryStatus, { to: EnquiryStatus; label: string }>> = {
  New: { to: 'Called', label: 'Mark as called' },
  Called: { to: 'Confirmed', label: 'Confirm order' },
  Confirmed: { to: 'Done', label: 'Mark as done' },
};

// Older rows were saved as a JSON string inside the jsonb column, and without names or prices.
export function readLines(raw: unknown): EnquiryLine[] {
  let value = raw;
  if (typeof value === 'string') { try { value = JSON.parse(value); } catch { return []; } }
  if (!Array.isArray(value)) return [];
  return value.flatMap(line => {
    if (!line || typeof line !== 'object' || typeof line.slug !== 'string') return [];
    return [{ slug: line.slug, name: typeof line.name === 'string' ? line.name : '', price: typeof line.price === 'string' ? line.price : '', quantity: Number(line.quantity) || 1 }];
  });
}

export const lineTotal = (line: EnquiryLine) => (splitPrice(line.price).amount ?? 0) * line.quantity;

// Digits with the country code, or null when it is not an Indian mobile number.
export function whatsappNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  const number = digits.length === 10 ? `91${digits}` : digits;
  return /^91[6-9]\d{9}$/.test(number) ? number : null;
}

// Hands the picture and the number to the Android app, which opens that chat in WhatsApp. If the
// app is missing or old, Chrome opens the fallback instead. `image` is URL-safe base64.
export function appSendLink(number: string, image: string, fallback: string): string {
  return `intent://send#Intent;scheme=dhawanadmin;package=com.dhawanfoams.admin;S.phone=${number};S.image=${image};S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
}

export function whatsappLink(enquiry: Pick<Enquiry, 'phone' | 'name' | 'items' | 'total'>): string | null {
  const number = whatsappNumber(enquiry.phone);
  if (!number) return null;
  const lines = enquiry.items.map(i => `- ${i.name || i.slug}: ${quantityLabel(i.quantity, i.price)}${i.price ? ` at ${i.price} = ${formatINR(lineTotal(i))}` : ''}`).join('\n');
  return `https://wa.me/${number}?text=${encodeURIComponent(`Hello${enquiry.name ? ` ${enquiry.name}` : ''}, this is Dhawan Foam & Sofa Materials about your enquiry:\n${lines}\nTotal: ${formatINR(enquiry.total)}`)}`;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
