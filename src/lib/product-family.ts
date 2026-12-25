// Groups products that differ only by size or pack, so a listing shows one card per range.
// Anything it does not recognise (for example a renamed product) simply stays a card of its own.
import type { Product } from './catalogue';

export type FamilyOption = { product: Product; label: string };
export type ProductFamily = { key: string; title: string; optionName: string; options: FamilyOption[] };

const amount = (p: Product) => Number(p.price.replace(/,/g, '').match(/\d+(\.\d+)?/)?.[0] ?? 0);
const HEIGHT = /\s*(\d+(?:\.\d+)?)\s*"\s*$/;

function describe(p: Product): { title: string; label: string; optionName: string } {
  const name = p.name.trim().replace('Sleepweel', 'Sleepwell');
  const own = { title: name, label: '', optionName: 'Size' };
  switch (p.category) {
    case 'Foams': {
      const m = name.match(/^(.*?)\s+(\d+)×(\d+)×(\d+)(?:mm)?$/);
      return m ? { title: m[1]!, label: `${m[2]}×${m[3]} in, ${m[4]} mm`, optionName: 'Sheet size and thickness' } : own;
    }
    case 'Sofa Legs': {
      const m = name.match(/^(.*?Sofa Leg)\s*(.*?)\s*(\d+(?:\.\d+)?)\s*"$/);
      if (!m) return own;
      const shape = m[2]!.replace(/\s*leg$/i, '').toLowerCase().replace(/^l t$/, 'LT').replace(/^./, c => c.toUpperCase());
      return { title: shape ? `${m[1]}, ${shape}` : m[1]!, label: `${m[3]} inch`, optionName: 'Height' };
    }
    case 'Adhesives': return p.sizes && name.endsWith(p.sizes) ? { title: name.slice(0, -p.sizes.length).trim(), label: p.sizes, optionName: 'Pack' } : own;
    case 'Protectors': {
      const m = name.match(/^(.*?)\s+(\d+×\d+)$/);
      return m ? { title: m[1]!, label: `${m[2]} inch`, optionName: 'Mattress size' } : own;
    }
    case 'Staple Pins': {
      const m = name.match(/^(.*?)\s+\((Box|Piece)\)$/);
      return m ? { title: m[1]!, label: m[2]!, optionName: 'Sold by' } : own;
    }
    case 'Fasteners': {
      const mm = name.match(/^(.*?)\s+(\d+)mm$/);
      if (mm) return { title: mm[1]!, label: `${mm[2]} mm`, optionName: 'Length' };
      const inch = name.match(HEIGHT);
      return inch ? { title: name.replace(HEIGHT, ''), label: `${inch[1]} inch`, optionName: 'Length' } : own;
    }
    case 'Niwar': {
      const inch = name.match(HEIGHT);
      return inch ? { title: name.replace(HEIGHT, ''), label: `${inch[1]} inch`, optionName: 'Width' } : own;
    }
    default: return own;
  }
}

function compareOptions(a: FamilyOption, b: FamilyOption): number {
  if (a.product.category === 'Foams') {
    const [x, y] = [a, b].map(o => (o.label.match(/\d+/g) ?? []).map(Number));
    // Full sheets before cut cushions, then thinnest first.
    return (y![0] ?? 0) - (x![0] ?? 0) || (x![1] ?? 0) - (y![1] ?? 0) || (x![2] ?? 0) - (y![2] ?? 0);
  }
  const byPrice = amount(a.product) - amount(b.product);
  const byLabel = a.label.localeCompare(b.label, undefined, { numeric: true });
  return ['Adhesives', 'Staple Pins'].includes(a.product.category) ? byPrice || byLabel : (parseFloat(a.label) - parseFloat(b.label)) || byLabel;
}

export function buildFamilies(products: Product[]): ProductFamily[] {
  const families = new Map<string, ProductFamily>();
  for (const product of products) {
    const { title, label, optionName } = describe(product);
    const key = `${product.category} ${title}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const family = families.get(key) ?? { key, title, optionName, options: [] };
    family.options.push({ product, label });
    families.set(key, family);
  }
  for (const family of families.values()) family.options.sort(compareOptions);
  return [...families.values()];
}

export function familyPrice(family: ProductFamily): { from: number; to: number; unit: string } {
  const amounts = family.options.map(o => amount(o.product));
  const units = new Set(family.options.map(o => o.product.price.split('/')[1]?.trim() ?? ''));
  return { from: Math.min(...amounts), to: Math.max(...amounts), unit: units.size === 1 ? [...units][0]! : '' };
}

// The same size in the other density, so foam buyers can compare without going back.
export function densitySiblings(product: Product, families: ProductFamily[]): FamilyOption[] {
  if (product.category !== 'Foams') return [];
  const mine = describe(product);
  const base = mine.title.replace(/\s*\d+D$/, '');
  return families.flatMap(f => f.options).filter(o => {
    const other = describe(o.product);
    return o.product.category === 'Foams' && other.title.replace(/\s*\d+D$/, '') === base && other.label === mine.label;
  }).map(o => ({ product: o.product, label: o.product.density })).sort((a, b) => a.label.localeCompare(b.label));
}
