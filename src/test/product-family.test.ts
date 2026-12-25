import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Product } from '@/lib/catalogue';
import familyImages from '@/lib/family-images.json';
import { buildFamilies, densitySiblings, familyPrice } from '@/lib/product-family';

const make = (category: string, name: string, price: string, extra: Partial<Product> = {}): Product => ({ slug: name, name, category, type: '', images: [], price, density: '', sizes: '', description: '', ...extra });
const foam = (density: string, size: string, price: string) => make('Foams', `Featherfoam (Sleepwell) ${density} ${size}`, price, { density });

describe('product families', () => {
  it('puts every size of one foam and density together, full sheets and thin ones first', () => {
    const [family, ...rest] = buildFamilies([foam('32D', '72×35×100mm', '₹3685 / sheet'), foam('32D', '72×35×20mm', '₹745 / sheet'), foam('32D', '21×22×90mm', '₹610 / sheet')]);
    expect(rest).toEqual([]);
    expect(family!.title).toBe('Featherfoam (Sleepwell) 32D');
    expect(family!.options.map(o => o.label)).toEqual(['72×35 in, 20 mm', '72×35 in, 100 mm', '21×22 in, 90 mm']);
    expect(familyPrice(family!)).toEqual({ from: 610, to: 3685, unit: 'sheet' });
  });
  it('joins the rate list spelling "Sleepweel" with "Sleepwell"', () => {
    expect(buildFamilies([make('Foams', 'Featherfoam (Sleepweel) 32D 21×22×90mm', '₹610 / sheet'), foam('32D', '72×35×20mm', '₹745 / sheet')])).toHaveLength(1);
  });
  it('keeps leg shapes apart and joins "WIRE LEG" with "WIRE"', () => {
    const families = buildFamilies(['WIRE LEG 3"', 'WIRE 6"', 'L 2"', 'L T 4"', 'KULFI 4"'].map(s => make('Sofa Legs', `Golden Sofa Leg ${s}`, '₹40 / piece')));
    expect(families.map(f => [f.title, f.options.length])).toEqual([['Golden Sofa Leg, Wire', 2], ['Golden Sofa Leg, L', 1], ['Golden Sofa Leg, LT', 1], ['Golden Sofa Leg, Kulfi', 1]]);
  });
  it('orders screws by length and hides a mixed unit', () => {
    const [screws] = buildFamilies(['3"', '1"', '1.5"'].map((s, i) => make('Fasteners', `Screw ${s}`, i ? '₹200 / kg' : '₹200 / box')));
    expect(screws!.options.map(o => o.label)).toEqual(['1 inch', '1.5 inch', '3 inch']);
    expect(familyPrice(screws!).unit).toBe('');
  });
  it('finds the same foam size in the other density', () => {
    const list = [foam('32D', '72×35×20mm', '₹745 / sheet'), foam('40D', '72×35×20mm', '₹900 / sheet'), foam('40D', '72×35×25mm', '₹1125 / sheet')];
    expect(densitySiblings(list[0]!, buildFamilies(list)).map(o => [o.label, o.product.slug])).toEqual([['32D', list[0]!.slug], ['40D', list[1]!.slug]]);
  });
  it('leaves a renamed product as its own card', () => { expect(buildFamilies([make('Foams', 'My special foam', '₹10 / sheet')])[0]!.title).toBe('My special foam'); });
  it('has a file for every range picture', () => { for (const key of familyImages) expect(existsSync(`public/product-images/family/${key}.webp`), key).toBe(true); });
});
