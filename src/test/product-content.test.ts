import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import pictureCounts from '@/lib/product-images.json';
import { categoryStockImage, productContent, stockGallery } from '@/lib/product-content';

const base = { slug: 'x', name: '', category: '', type: '', price: '₹0 / piece', density: '', sizes: '' };
const leg = { ...base, name: 'Golden Sofa Leg WIRE LEG 3"', category: 'Sofa Legs', price: '₹40 / piece', sizes: 'WIRE LEG 3"' };

describe('product content', () => {
  it('has a file on disk for every listed picture', () => {
    for (const [slug, count] of Object.entries(pictureCounts)) for (let i = 1; i <= count; i++) expect(existsSync(`public/product-images/p/${slug}-${i}.webp`), slug).toBe(true);
    for (const c of ['Foams', 'Sofa Legs', 'Adhesives', 'Fabrics', 'Staple Pins', 'Niwar', 'Fasteners', 'Protectors']) expect(existsSync(`public${categoryStockImage(c)}`), c).toBe(true);
  });
  it('prices a set of four legs', () => { expect(productContent(leg)?.headline).toBe('Set of 4 for ₹160'); });
  it('works out adhesive price per litre from ml and litre packs', () => {
    expect(productContent({ ...base, category: 'Adhesives', price: '₹175 / 500ml', sizes: '500ml' })?.headline).toBe('Works out to ₹350 per litre');
    expect(productContent({ ...base, category: 'Adhesives', price: '₹1500 / 5 litre', sizes: '5 litre' })?.headline).toBe('Works out to ₹300 per litre');
  });
  it('shows no lookalike picture for leg shapes we have no photo of', () => { expect(stockGallery({ ...leg, sizes: 'STAR 5"' })).toEqual([]); });
  it('returns nothing for categories added later in admin', () => { expect(productContent({ ...base, category: 'New one' })).toBeNull(); });
});
