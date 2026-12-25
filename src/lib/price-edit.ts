// Prices are stored as text such as "₹745 / sheet". These change the amount and keep the unit.
const AMOUNT = /\d[\d,]*(?:\.\d+)?/;
export type PriceChange = { kind: 'percent' | 'rupees'; value: number; roundTo: 1 | 5 | 10 };

export function splitPrice(price: string): { amount: number | null; unit: string } {
  const match = price.match(AMOUNT);
  return { amount: match ? Number(match[0].replace(/,/g, '')) : null, unit: price.split('/').slice(1).join('/').trim() };
}
export function joinPrice(amount: number, unit: string): string { return `₹${amount}${unit.trim() ? ` / ${unit.trim()}` : ''}`; }

export function changePrice(price: string, change: PriceChange): string {
  const { amount, unit } = splitPrice(price);
  if (amount === null) return price;
  const raw = change.kind === 'percent' ? amount * (1 + change.value / 100) : amount + change.value;
  // Trim float noise first, so 110% of 50 rounds from 55 and not 55.00000000000001.
  return joinPrice(Math.max(1, Math.round(Number(raw.toFixed(6)) / change.roundTo) * change.roundTo), unit);
}
