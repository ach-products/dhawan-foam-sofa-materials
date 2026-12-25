import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight, Download, FileSpreadsheet, LogOut, PlayCircle, Plus, Store, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AlertCard } from '@/components/admin/home';
import { PhotoField } from '@/components/admin/photo-field';
import type { Admin } from '@/components/admin/use-admin';
import { getAdminToken } from '@/lib/admin-session';
import { downloadFile } from '@/lib/download';
import { PLACEHOLDER_IMAGE } from '@/lib/catalogue';
import { deleteCategory, saveCategory, type Category } from '@/lib/categories.functions';
import { displayPhoto } from '@/lib/photo-url';
import { categoryStockImage } from '@/lib/product-content';

export function MoreView({ admin, onGuide, onImport }: { admin: Admin; onGuide: () => void; onImport: () => void }) {
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  function exportProducts() {
    const rows = [['Name', 'Category', 'Type', 'Price', 'Specification', 'Sizes', 'Status'], ...admin.products.map(p => [p.name, p.category, p.type, p.price, p.density, p.sizes, p.status])];
    // The byte order mark makes Excel read the rupee sign correctly.
    downloadFile(new Blob(['\ufeff' + rows.map(r => r.map(c => `"${c.replaceAll('"', '""')}"`).join(',')).join('\n')], { type: 'text/csv' }), 'dhawan-products.csv');
  }
  return <>
    <h1>More</h1>
    <AlertCard admin={admin} />
    <section><div className="ad-section-head"><h2>Categories</h2><button type="button" onClick={() => setEditing('new')}><Plus size={16} /> Add</button></div>
      <div className="ad-list">{admin.categories.map(c => <button key={c.name} type="button" className="ad-link" onClick={() => setEditing(c)}><img src={displayPhoto(c.image, 640) || categoryStockImage(c.name) || PLACEHOLDER_IMAGE} alt="" loading="lazy" /><span>{c.name}</span><b>{admin.products.filter(p => p.category === c.name).length}</b><ChevronRight size={18} /></button>)}</div></section>
    <section><div className="ad-section-head"><h2>Shop</h2></div><div className="ad-list">
      <button type="button" className="ad-link" onClick={onGuide}><PlayCircle size={20} /><span>How to use this app</span><ChevronRight size={18} /></button>
      <Link to="/" className="ad-link"><Store size={20} /><span>Open the website</span><ChevronRight size={18} /></Link>
      <button type="button" className="ad-link" onClick={onImport}><FileSpreadsheet size={20} /><span>Add products with Excel</span><ChevronRight size={18} /></button>
      <button type="button" className="ad-link" onClick={exportProducts}><Download size={20} /><span>Download price list (Excel)</span><ChevronRight size={18} /></button>
      <button type="button" className="ad-link" onClick={() => void admin.logout()}><LogOut size={20} /><span>Log out</span><ChevronRight size={18} /></button>
    </div></section>
    {editing && <CategoryEditor admin={admin} category={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
  </>;
}

function CategoryEditor({ admin, category, onClose }: { admin: Admin; category?: Category | undefined; onClose: () => void }) {
  const [form, setForm] = useState<Category>(category ?? { name: '', description: '', specification: 'Specification', size: 'Size', image: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const set = (patch: Partial<Category>) => setForm(f => ({ ...f, ...patch }));
  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true); setError('');
    try { await action(); admin.notify(done); await admin.reloadProducts().catch(() => undefined); onClose(); }
    catch (err) { setError(admin.explain(err)); setBusy(false); setConfirming(false); }
  }
  function submit(e: FormEvent) { e.preventDefault(); void run(() => saveCategory({ data: { category: { ...form, name: form.name.trim() }, token: getAdminToken(), ...(category ? { originalName: category.name } : {}) } }), 'Category saved'); }
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}><DialogContent className="ad-dialog"><DialogTitle>{category ? 'Edit category' : 'Add category'}</DialogTitle><DialogDescription>Shown on the website's home page.</DialogDescription>
    <form className="ad-form" onSubmit={submit}>
      <PhotoField single images={form.image ? [form.image] : []} onChange={v => set({ image: v[0] ?? '' })} fallback={categoryStockImage(form.name) ?? undefined} />
      <label>Name<Input required value={form.name} onChange={e => set({ name: e.target.value })} /></label>
      <label>Description<Textarea rows={2} value={form.description} onChange={e => set({ description: e.target.value })} /></label>
      <div className="ad-price-fields"><label>Detail label<Input required value={form.specification} onChange={e => set({ specification: e.target.value })} /></label><label>Size label<Input required value={form.size} onChange={e => set({ size: e.target.value })} /></label></div>
      {error && <p role="alert" className="ad-error">{error}</p>}
      <div className="ad-dialog-actions">{category && (confirming ? <Button type="button" variant="destructive" disabled={busy} onClick={() => void run(() => deleteCategory({ data: { name: category.name, token: getAdminToken() } }), 'Category deleted')}>Yes, delete</Button> : <Button type="button" variant="outline" aria-label="Delete category" onClick={() => setConfirming(true)}><Trash2 /> Delete</Button>)}<Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button></div>
    </form></DialogContent></Dialog>;
}
