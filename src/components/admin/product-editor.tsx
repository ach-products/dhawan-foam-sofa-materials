import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { ChevronDown, ChevronLeft, Copy, ExternalLink, FileSpreadsheet, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { PhotoField } from '@/components/admin/photo-field';
import type { Admin } from '@/components/admin/use-admin';
import type { AdminProduct } from '@/lib/admin-catalogue';
import { getAdminToken } from '@/lib/admin-session';
import { categorySlug } from '@/lib/catalogue';
import { stockGallery } from '@/lib/product-content';
import { deleteProducts, saveProduct } from '@/lib/products.functions';
import { joinPrice, splitPrice } from '@/lib/price-edit';

const UNITS = ['piece', 'sheet', 'meter', 'kg', 'roll', 'box', 'packet', 'set', 'litre'];
const blank: AdminProduct = { slug: '', name: '', category: '', type: '', price: '', density: '', sizes: '', description: '', images: [], tag: '', status: 'Published', updated: '' };

export function ProductEditor({ admin, product, copyOf, onDone, onCopy, onImport }: { admin: Admin; product?: AdminProduct | undefined; copyOf?: AdminProduct | undefined; onDone: () => void; onCopy: (slug: string) => void; onImport: () => void }) {
  const [form, setForm] = useState<AdminProduct>(() => product ?? (copyOf ? { ...copyOf, slug: '', images: [] } : blank));
  const start = splitPrice(form.price);
  const [amount, setAmount] = useState(start.amount === null ? '' : String(start.amount));
  const [unit, setUnit] = useState(start.unit || (product ? '' : 'piece'));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const dirty = useRef(false);
  useEffect(() => { scrollTo(0, 0); }, []);
  useBlocker({ shouldBlockFn: () => dirty.current && !window.confirm('Leave without saving your changes?'), enableBeforeUnload: () => dirty.current });

  const category = admin.categories.find(c => c.name === form.category);
  function set<K extends keyof AdminProduct>(key: K, value: AdminProduct[K]) { dirty.current = true; setForm(f => ({ ...f, [key]: value })); }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.category) return setError('Choose a category.');
    if (!(Number(amount) > 0)) return setError('Enter a price above zero.');
    const base = categorySlug(form.name);
    if (!base) return setError('Use some English letters or numbers in the name. They become the web address.');
    let slug = product?.slug ?? base;
    if (!product) for (let n = 2; admin.products.some(p => p.slug === slug); n++) slug = `${base}-${n}`;
    const next = { ...form, slug, name: form.name.trim(), type: form.type.trim() || form.category, price: joinPrice(Number(amount), unit) };
    setBusy(true); setError('');
    try {
      await saveProduct({ data: { product: next, token: getAdminToken(), ...(product ? { originalSlug: product.slug } : {}) } });
      dirty.current = false;
      admin.notify(product ? 'Saved. The website is updated.' : next.status === 'Published' ? 'Added to the website' : 'Added, hidden from the shop');
      await admin.reloadProducts().catch(() => undefined);
      onDone();
    } catch (err) { setError(admin.explain(err)); setBusy(false); }
  }
  async function remove() {
    setBusy(true);
    try { await deleteProducts({ data: { slugs: [product!.slug], token: getAdminToken() } }); dirty.current = false; admin.notify('Product deleted'); await admin.reloadProducts().catch(() => undefined); onDone(); }
    catch (err) { setConfirming(false); setError(admin.explain(err)); setBusy(false); }
  }

  return <form className="ad-editor" onSubmit={submit}>
    <button type="button" className="ad-back" onClick={onDone}><ChevronLeft size={20} /> Products</button>
    <h1>{product ? 'Edit product' : copyOf ? 'Copy product' : 'Add product'}</h1>
    {!product && !copyOf && <Button type="button" variant="outline" className="ad-quote-open" onClick={onImport}><FileSpreadsheet /> Add many with Excel</Button>}
    <section className="ad-card"><h2>Photos</h2><PhotoField images={form.images} onChange={v => set('images', v)} fallback={form.category && form.name ? stockGallery(form)[0] : undefined} /></section>
    <section className="ad-card">
      <label>Product name<Input required maxLength={160} value={form.name} onChange={e => set('name', e.target.value)} placeholder="Name with size, as customers ask for it" /></label>
      <label>Category<select required value={form.category} onChange={e => set('category', e.target.value)}><option value="" disabled>Choose a category</option>{admin.categories.map(c => <option key={c.name}>{c.name}</option>)}</select></label>
      <div className="ad-price-fields"><label>Price (₹)<Input required type="number" inputMode="decimal" min="1" step="any" value={amount} onChange={e => { dirty.current = true; setAmount(e.target.value); }} /></label>
        <label>Per<Input list="ad-units" maxLength={30} value={unit} onChange={e => { dirty.current = true; setUnit(e.target.value); }} /><datalist id="ad-units">{UNITS.map(u => <option key={u} value={u} />)}</datalist></label></div>
      <div className="ad-switch-row"><span><strong>Show in shop</strong><small>{form.status === 'Published' ? 'Customers can see it' : 'Hidden from customers'}</small></span><Switch aria-label="Show in shop" checked={form.status === 'Published'} onCheckedChange={on => set('status', on ? 'Published' : 'Draft')} /></div>
    </section>
    <details className="ad-card ad-more-fields" open={!!product || !!copyOf}><summary>Size and details <ChevronDown size={18} /></summary>
      <label>{category?.size ?? 'Size'}<Input value={form.sizes} onChange={e => set('sizes', e.target.value)} /></label>
      <label>{category?.specification ?? 'Specification'}<Input value={form.density} onChange={e => set('density', e.target.value)} /></label>
      <label>Brand or type<Input value={form.type} onChange={e => set('type', e.target.value)} /></label>
      <label>Description<Textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)} /></label>
      <label>Badge<select value={form.tag ?? ''} onChange={e => set('tag', e.target.value)}><option value="">None</option><option value="BULK FAVOURITE">Bulk favourite</option><option value="POPULAR">Popular</option><option value="PREMIUM">Premium</option></select></label>
    </details>
    {product && <div className="ad-editor-extra">
      {product.status === 'Published' && <Button asChild variant="outline"><a href={`/products/${product.slug}`} target="_blank" rel="noreferrer"><ExternalLink /> View in shop</a></Button>}
      <Button type="button" variant="outline" onClick={() => onCopy(product.slug)}><Copy /> Make a copy</Button>
      <Button type="button" variant="outline" className="is-danger" onClick={() => setConfirming(true)}><Trash2 /> Delete</Button>
    </div>}
    <div className="ad-actionbar">{error && <p role="alert" className="ad-error">{error}</p>}<Button type="submit" disabled={busy}><Save /> {busy ? 'Saving…' : product ? 'Save changes' : 'Add product'}</Button></div>
    <Dialog open={confirming} onOpenChange={setConfirming}><DialogContent className="ad-dialog"><DialogTitle>Delete this product?</DialogTitle><DialogDescription>{product?.name} is removed for good, with its photos. To take it off the shop for now, hide it instead.</DialogDescription><div className="ad-dialog-actions"><Button type="button" variant="outline" onClick={() => setConfirming(false)}>Keep</Button><Button type="button" variant="destructive" disabled={busy} onClick={() => void remove()}><Trash2 /> Delete</Button></div></DialogContent></Dialog>
  </form>;
}
