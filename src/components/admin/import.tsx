import { useState } from 'react';
import { ChevronLeft, Download, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Admin } from '@/components/admin/use-admin';
import { getAdminToken } from '@/lib/admin-session';
import { downloadFile } from '@/lib/download';
import { readRows, readSheet, sampleSheet, type ImportResult } from '@/lib/import-sheet';
import { importProducts } from '@/lib/products.functions';

export function ImportView({ admin, onBack, onDone }: { admin: Admin; onBack: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState<'sample' | 'read' | 'save' | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState('');
  async function sample() {
    setBusy('sample'); setError('');
    try { downloadFile(await sampleSheet(admin.categories), 'dhawan-products-sample.xlsx'); }
    catch (err) { console.error(err); setError('The sample could not be made. Check your internet and try again.'); }
    setBusy(null);
  }
  async function read(file: File) {
    setBusy('read'); setError(''); setResult(null); setFileName(file.name);
    try { setResult(readRows(await readSheet(file), admin.categories.map(c => c.name), admin.products.map(p => p.name))); }
    catch (err) { console.error(err); setError('This file could not be read. Save it as an Excel workbook (.xlsx) and try again.'); }
    setBusy(null);
  }
  async function save() {
    setBusy('save'); setError('');
    try {
      const { added } = await importProducts({ data: { token: getAdminToken(), products: result!.ready } });
      admin.notify(`${added} ${added === 1 ? 'product' : 'products'} added`);
      await admin.reloadProducts().catch(() => undefined);
      onDone();
    } catch (err) { setError(admin.explain(err)); setBusy(null); }
  }
  return <div className="ad-detail">
    <button type="button" className="ad-back" onClick={onBack}><ChevronLeft size={20} /> Back</button>
    <h1>Add products with Excel</h1>
    <section className="ad-card"><h2>1. Fill the sample sheet</h2><p>It has the right columns and a list of your categories. Write one product in each row.</p>
      <Button variant="outline" disabled={!!busy} onClick={() => void sample()}><Download /> {busy === 'sample' ? 'Making the sheet…' : 'Download sample sheet'}</Button></section>
    <section className="ad-card"><h2>2. Choose your filled sheet</h2>
      <label className="ad-file"><FileSpreadsheet size={18} /> {busy === 'read' ? 'Reading…' : result ? 'Choose another file' : 'Choose Excel file'}<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={!!busy} onChange={e => { const input = e.target, file = input.files?.[0]; if (file) void read(file).finally(() => { input.value = ''; }); }} /></label>
      {fileName && <p className="ad-hint">{fileName}</p>}</section>
    {result && <section className="ad-card"><h2>3. Check before adding</h2>
      <p>{result.ready.length} ready to add{result.existing.length ? `, ${result.existing.length} already in the app and skipped` : ''}{result.problems.length ? `, ${result.problems.length} need fixing` : ''}.</p>
      {result.problems.length > 0 && <ul className="ad-import-problems">{result.problems.map((p, i) => <li key={i}><b>Row {p.row}</b> {p.text}</li>)}</ul>}
      {result.ready.length > 0 && <ul className="ad-preview is-import">{result.ready.map(p => <li key={p.name}><span>{p.name}<small>{p.category}{p.status === 'Draft' ? ', hidden' : ''}</small></span><b>{p.price}</b></li>)}</ul>}
      {result.ready.length > 0 && result.problems.length > 0 && <p className="ad-hint">Rows that need fixing are left out. Correct them in the sheet and choose it again. Products already added are skipped.</p>}
    </section>}
    {error && !result?.ready.length && <p role="alert" className="ad-error">{error}</p>}
    {!!result?.ready.length && <div className="ad-actionbar">{error && <p role="alert" className="ad-error">{error}</p>}<Button disabled={!!busy} onClick={() => void save()}>{busy === 'save' ? 'Adding…' : `Add ${result.ready.length} ${result.ready.length === 1 ? 'product' : 'products'}`}</Button></div>}
  </div>;
}
