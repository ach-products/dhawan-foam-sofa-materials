import { describe, expect, it } from 'vitest';
import { isHeic } from '@/lib/compress-image';
import { readRows, readSheet, sampleSheet } from '@/lib/import-sheet';
import { quantityLabel } from '@/lib/price-edit';

const head = ['Name *', 'Category *', 'Price *', 'Per', 'Size', 'Specification', 'Brand', 'Description', 'Show in shop'];
const read = (...rows: string[][]) => readRows([head, ...rows], ['Foams', 'Sofa Legs'], ['Old Leg 4"']);

describe('Excel import', () => {
  it('reads a full row and fills what was left empty', () => {
    expect(read(['32D  sheet', 'foams', '₹1,850', 'sheet', '72×35', '32D', 'Sleepwell', 'Firm', 'No'], ['Gold leg', 'Sofa Legs', '45']).ready).toEqual([
      { name: '32D sheet', category: 'Foams', price: '₹1850 / sheet', sizes: '72×35', density: '32D', type: 'Sleepwell', description: 'Firm', status: 'Draft' },
      { name: 'Gold leg', category: 'Sofa Legs', price: '₹45 / piece', sizes: '', density: '', type: 'Sofa Legs', description: '', status: 'Published' },
    ]);
  });
  it('skips examples, blank rows and products already in the app', () => {
    const result = read(['Example: foam', 'Foams', '10'], [], ['old leg 4"', 'Sofa Legs', '40']);
    expect(result).toEqual({ ready: [], problems: [], existing: ['old leg 4"'] });
  });
  it('names the row that needs fixing', () => {
    const result = read(['A', 'Chairs', '10'], ['B', 'Foams', 'call'], ['', 'Foams', '10'], ['C', 'Foams', '-5'], ['D', 'Foams', '5'], ['d', 'Foams', '6']);
    expect(result.problems.map(p => p.row)).toEqual([2, 3, 4, 5, 7]);
    expect(result.ready).toHaveLength(1);
  });
  it('refuses a sheet without the headings', () => { expect(readRows([['x']], [], []).problems).toHaveLength(1); });
  it('can read back its own sample without adding anything', async () => {
    const blob = await sampleSheet([{ name: 'Foams' }, { name: 'Sofa Legs' }]);
    const bytes = await new Promise<ArrayBuffer>(done => { const reader = new FileReader(); reader.onload = () => done(reader.result as ArrayBuffer); reader.readAsArrayBuffer(blob); });
    const rows = await readSheet({ arrayBuffer: async () => bytes } as File);
    expect(rows[0]).toEqual(head);
    expect(readRows(rows, ['Foams', 'Sofa Legs'], [])).toEqual({ ready: [], problems: [], existing: [] });
  });
});

describe('quantities', () => {
  it('names the unit', () => {
    expect(['₹10 / metre', '₹5 / piece', '₹6000 / 25 litre', '₹250 / kg', '₹9'].map(p => quantityLabel(1, p))).toEqual(['1 metre', '1 piece', '1 × 25 litre', '1 kg', 'Qty 1']);
    expect(['₹10 / metre', '₹5 / box', '₹250 / kg'].map(p => quantityLabel(12, p))).toEqual(['12 metres', '12 boxes', '12 kg']);
  });
});

it('spots HEIC photos by content', () => {
  const head = (brand: string) => new TextEncoder().encode(`\0\0\0\x18ftyp${brand}`);
  expect([isHeic(head('heic')), isHeic(head('mif1')), isHeic(head('avif')), isHeic(new Uint8Array([255, 216, 255]))]).toEqual([true, true, false, false]);
});
