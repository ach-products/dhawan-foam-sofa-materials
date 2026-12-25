// Reads and writes the Excel sheet for adding many products at once. The reader is loaded on
// demand because it is large and only the import screen needs it.
import { joinPrice, splitPrice } from '@/lib/price-edit';

export type ImportRow = { name: string; category: string; price: string; sizes: string; density: string; type: string; description: string; status: 'Published' | 'Draft' };
export type ImportResult = { ready: ImportRow[]; problems: { row: number; text: string }[]; existing: string[] };
export const MAX_ROWS = 500;

const COLUMNS = [
  { key: 'name', title: 'Name', width: 38, match: ['name', 'product name', 'item'] },
  { key: 'category', title: 'Category', width: 18, match: ['category'] },
  { key: 'price', title: 'Price', width: 12, match: ['price', 'rate'] },
  { key: 'unit', title: 'Per', width: 12, match: ['per', 'unit'] },
  { key: 'sizes', title: 'Size', width: 18, match: ['size', 'sizes'] },
  { key: 'density', title: 'Specification', width: 18, match: ['specification', 'density'] },
  { key: 'type', title: 'Brand', width: 22, match: ['brand', 'type', 'brand or type'] },
  { key: 'description', title: 'Description', width: 40, match: ['description'] },
  { key: 'show', title: 'Show in shop', width: 14, match: ['show in shop', 'show', 'status'] },
] as const;
type Key = (typeof COLUMNS)[number]['key'];
const LIMITS: Partial<Record<Key, number>> = { name: 160, unit: 30, sizes: 200, density: 200, type: 120, description: 2000 };
const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();
const same = (text: string) => tidy(text).toLowerCase();

export function readRows(rows: string[][], categories: string[], existingNames: string[]): ImportResult {
  const result: ImportResult = { ready: [], problems: [], existing: [] };
  const heading = (cell: string) => same(cell).replace(/\s*(\*|\(.*\))$/, '');
  const isHeading = (row: string[], key: Key) => row.some(c => (COLUMNS.find(x => x.key === key)!.match as readonly string[]).includes(heading(c)));
  const top = rows.findIndex((row, i) => i < 10 && isHeading(row, 'name') && isHeading(row, 'price'));
  if (top < 0) { result.problems.push({ row: 1, text: 'The headings Name, Category and Price were not found. Use the sample sheet.' }); return result; }
  const headings = rows[top]!.map(heading);
  const at = Object.fromEntries(COLUMNS.map(c => [c.key, headings.findIndex(h => (c.match as readonly string[]).includes(h))])) as Record<Key, number>;
  const known = new Set(existingNames.map(same)), seen = new Set<string>();
  for (let i = top + 1; i < rows.length; i++) {
    const cell = (key: Key) => (at[key] < 0 ? '' : tidy(rows[i]![at[key]] ?? ''));
    const name = cell('name');
    if (rows[i]!.every(c => !c.trim()) || /^example\b/i.test(name)) continue;
    const problem = (text: string) => result.problems.push({ row: i + 1, text: name ? `${name}: ${text}` : text });
    if (!name) { problem('Name is missing.'); continue; }
    if (!/[a-z0-9]/i.test(name)) { problem('Use some English letters or numbers in the name.'); continue; }
    const long = COLUMNS.find(c => cell(c.key).length > (LIMITS[c.key] ?? Infinity));
    if (long) { problem(`${long.title} is too long.`); continue; }
    const category = categories.find(c => same(c) === same(cell('category')));
    if (!category) { problem(cell('category') ? `There is no category called "${cell('category')}".` : 'Category is missing.'); continue; }
    const typed = splitPrice(cell('price'));
    if (!typed.amount || cell('price').includes('-')) { problem('Price must be a number above zero.'); continue; }
    if (known.has(same(name))) { result.existing.push(name); continue; }
    if (seen.has(same(name))) { problem('This name is in the sheet twice.'); continue; }
    if (result.ready.length === MAX_ROWS) { problem(`Only ${MAX_ROWS} products can be added at a time.`); break; }
    seen.add(same(name));
    result.ready.push({ name, category, price: joinPrice(typed.amount, cell('unit') || typed.unit || 'piece'), sizes: cell('sizes'), density: cell('density'), type: cell('type') || category, description: cell('description'), status: /^(no|n|hide|hidden|draft)$/i.test(cell('show')) ? 'Draft' : 'Published' });
  }
  return result;
}

export async function readSheet(file: File): Promise<string[][]> {
  const { default: ExcelJS } = await import('exceljs');
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0];
  if (!sheet) return [];
  const rows: string[][] = [];
  sheet.eachRow({ includeEmpty: true }, (row, number) => {
    const cells: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, column) => {
      const value = cell.value;
      const plain = value && typeof value === 'object' && 'result' in value ? value.result : value;
      cells[column - 1] = plain == null ? '' : typeof plain === 'object' ? cell.text : String(plain);
    });
    rows[number - 1] = Array.from(cells, c => c ?? '');
  });
  return Array.from(rows, r => r ?? []);
}

export async function sampleSheet(categories: { name: string }[]): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs');
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet('Products', { views: [{ state: 'frozen', ySplit: 1 }] });
  const required: Key[] = ['name', 'category', 'price'];
  sheet.columns = COLUMNS.map(c => ({ header: c.title + (required.includes(c.key) ? ' *' : ''), key: c.key, width: c.width }));
  const head = sheet.getRow(1);
  head.height = 24;
  head.eachCell(cell => { cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF004082' } }; cell.alignment = { vertical: 'middle' }; });
  const name = (n: number) => categories[n % Math.max(1, categories.length)]?.name ?? '';
  const pick = (want: string, n: number) => categories.find(c => c.name === want)?.name ?? name(n);
  sheet.addRow({ name: 'Example: 32D foam sheet 72×35×50mm', category: pick('Foams', 0), price: 1850, unit: 'sheet', sizes: '72×35×50mm', density: '32D', type: 'Your brand', description: 'Medium firm foam for sofa seats', show: 'Yes' });
  sheet.addRow({ name: 'Example: Gold sofa leg 4 inch', category: pick('Sofa Legs', 1), price: 45, unit: 'piece', sizes: '4 inch', density: 'Gold', show: 'Yes' });
  sheet.addRow({ name: 'Example: Velvet fabric, blue', category: pick('Fabrics', 2), price: 320, unit: 'metre', sizes: '54 inch wide', density: 'Velvet', show: 'No' });
  for (let r = 2; r <= 4; r++) sheet.getRow(r).eachCell(cell => { cell.font = { italic: true, color: { argb: 'FF7A8794' } }; });
  const lists = book.addWorksheet('Lists');
  lists.getColumn(1).width = 24; lists.getColumn(2).width = 16;
  const units = ['piece', 'sheet', 'metre', 'kg', 'roll', 'box', 'packet', 'set', 'litre'];
  lists.addRow(['Categories', 'Per']).font = { bold: true };
  for (let i = 0; i < Math.max(units.length, categories.length); i++) lists.addRow([categories[i]?.name ?? '', units[i] ?? '']);
  for (let r = 2; r <= MAX_ROWS + 4; r++) {
    sheet.getCell(r, 2).dataValidation = { type: 'list', allowBlank: true, formulae: [`Lists!$A$2:$A$${categories.length + 1}`], showErrorMessage: true, errorTitle: 'Category', error: 'Choose a category from the list.' };
    sheet.getCell(r, 4).dataValidation = { type: 'list', allowBlank: true, formulae: [`Lists!$B$2:$B$${units.length + 1}`] };
    sheet.getCell(r, 9).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Yes,No"'] };
    // Text, so Excel does not turn a size such as 3-4 into a date.
    sheet.getCell(r, 5).numFmt = '@'; sheet.getCell(r, 6).numFmt = '@';
  }
  const help = book.addWorksheet('How to fill');
  help.getColumn(1).width = 90;
  for (const line of ['Write one product in each row of the Products sheet.', 'Name, Category and Price are needed. The rest can stay empty.', 'Choose the category from the list in the cell. Add new categories in the app first.', 'Price is only the number, for example 1850. Write what it is for under Per, for example sheet.', 'Show in shop: Yes shows it to customers, No keeps it hidden.', 'Rows whose name starts with "Example" are never added. You can delete them.', 'Products already in the app with the same name are skipped, not changed.', 'Photos are added in the app, after the products.']) help.addRow([line]);
  return new Blob([await book.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
