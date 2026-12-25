import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Eye, EyeOff, IndianRupee, ListChecks, Package, Search, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import type { Admin } from '@/components/admin/use-admin';
import type { AdminProduct } from '@/lib/admin-catalogue';
import { getAdminToken } from '@/lib/admin-session';
import { normalizeForSearch, primaryImage } from '@/lib/catalogue';
import { displayPhoto } from '@/lib/photo-url';
import { stockGallery } from '@/lib/product-content';
import { deleteProducts, updateProducts } from '@/lib/products.functions';
import { changePrice, joinPrice, splitPrice, type PriceChange } from '@/lib/price-edit';

type Change = { slug: string; price?: string; status?: 'Published' | 'Draft' };
// Keeps the search when a product is opened from the list and closed again.
export const listMemory = { query: '', limit: 40 };
export const needsPhoto = (p: AdminProduct) => p.images.length === 0 && stockGallery(p).length === 0;

export function ProductsView({ admin, category, show, onCategory, onShow, onEdit, startSelecting = false }: {
  admin: Admin; startSelecting?: boolean; category: string; show: string; onCategory: (c: string) => void; onShow: (s: string) => void; onEdit: (slug: string) => void;
}) {
  const [query, setQuery] = useState(listMemory.query);
  const [limit, setLimit] = useState(listMemory.limit);
  useEffect(() => { listMemory.query = query; listMemory.limit = limit; }, [query, limit]);
  const [selecting, setSelecting] = useState(startSelecting);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<'price' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => admin.products
    .filter(p => (!category || p.category === category)
      && (show === 'hidden' ? p.status === 'Draft' : show === 'photo' ? needsPhoto(p) : true)
      && normalizeForSearch(`${p.name} ${p.type} ${p.sizes}`).includes(normalizeForSearch(query.trim())))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })), [admin.products, category, show, query]);
  const chosen = admin.products.filter(p => selected.includes(p.slug));

  async function apply(changes: Change[], message: string, canUndo = true) {
    const before: Change[] = changes.map(c => { const p = admin.products.find(x => x.slug === c.slug)!; return { slug: c.slug, ...(c.price ? { price: p.price } : {}), ...(c.status ? { status: p.status } : {}) }; });
    const put = (rows: Change[]) => admin.setProducts(all => all.map(p => ({ ...p, ...rows.find(r => r.slug === p.slug) })));
    put(changes);
    try {
      await updateProducts({ data: { token: getAdminToken(), changes } });
      admin.notify(message, canUndo ? { undo: () => void apply(before, 'Change undone', false) } : {});
      // Photo links carry the time of the last change, so the next photo edit needs fresh ones.
      await admin.reloadProducts().catch(() => undefined);
      return true;
    } catch (error) { put(before); admin.notify(admin.explain(error), { bad: true }); return false; }
  }
  function stopSelecting() { setSelecting(false); setSelected([]); }
  async function bulk(changes: Change[], message: string) { setBusy(true); const ok = await apply(changes, message); setBusy(false); if (ok) { setDialog(null); stopSelecting(); } }
  async function remove() {
    setBusy(true);
    try { await deleteProducts({ data: { slugs: selected, token: getAdminToken() } }); admin.notify(`${selected.length} deleted`); setDialog(null); stopSelecting(); await admin.reloadProducts(); }
    catch (error) { admin.notify(admin.explain(error), { bad: true }); }
    setBusy(false);
  }

  return <>
    <div className="ad-title"><h1>Products</h1><Button variant="outline" onClick={() => (selecting ? stopSelecting() : setSelecting(true))}>{selecting ? <><X /> Cancel</> : <><ListChecks /> Select</>}</Button></div>
    <div className="ad-search"><Search size={18} /><input type="search" enterKeyHint="search" aria-label="Search products" placeholder="Search name or size" value={query} onChange={e => { setQuery(e.target.value); setLimit(40); }} />{query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><X size={18} /></button>}</div>
    <div className="ad-chips" role="group" aria-label="Category"><button type="button" aria-pressed={!category} onClick={() => onCategory('')}>All</button>{admin.categories.map(c => <button key={c.name} type="button" aria-pressed={category === c.name} onClick={() => onCategory(c.name)}>{c.name}</button>)}</div>
    <div className="ad-subbar"><span>{list.length} {list.length === 1 ? 'product' : 'products'}</span>
      {selecting ? <button type="button" onClick={() => setSelected(selected.length === list.length ? [] : list.map(p => p.slug))}>{selected.length === list.length && list.length > 0 ? 'Clear all' : `Select all ${list.length}`}</button>
        : <label>Show <select value={show} onChange={e => onShow(e.target.value)}><option value="">Everything</option><option value="hidden">Hidden from shop</option><option value="photo">Needs a photo</option></select></label>}
    </div>
    {list.length ? <ul className="ad-list">{list.slice(0, limit).map(p => <li key={p.slug} className={p.status === 'Draft' ? 'ad-product is-hidden' : 'ad-product'}>
      {selecting && <Checkbox aria-label={`Select ${p.name}`} checked={selected.includes(p.slug)} onCheckedChange={on => setSelected(on ? [...selected, p.slug] : selected.filter(s => s !== p.slug))} />}
      <button type="button" className="ad-product-main" onClick={() => (selecting ? setSelected(selected.includes(p.slug) ? selected.filter(s => s !== p.slug) : [...selected, p.slug]) : onEdit(p.slug))}>
        <img src={displayPhoto(primaryImage(p), 640)} alt="" loading="lazy" /><span><strong>{p.name}</strong><small>{p.status === 'Draft' ? 'Hidden from shop' : needsPhoto(p) ? 'Needs a photo' : p.category}</small></span>
      </button>
      {selecting ? <span className="ad-price-text">{p.price}</span> : <>
        <PriceCell product={p} onSave={price => apply([{ slug: p.slug, price }], `${p.name}: ${price}`)} />
        <Switch aria-label={`Show ${p.name} in the shop`} checked={p.status === 'Published'} onCheckedChange={on => void apply([{ slug: p.slug, status: on ? 'Published' : 'Draft' }], on ? 'Now visible in the shop' : 'Hidden from the shop')} />
      </>}
    </li>)}</ul> : <div className="ad-empty"><Package /><h2>No products found</h2><Button variant="outline" onClick={() => { setQuery(''); onCategory(''); onShow(''); }}>Show everything</Button></div>}
    {limit < list.length && <Button variant="outline" className="ad-more" onClick={() => setLimit(limit + 40)}>Show more</Button>}
    {selecting && <div className="ad-actionbar is-bulk"><span>{selected.length} selected</span>
      <Button disabled={!selected.length} onClick={() => setDialog('price')}><IndianRupee /> Change prices</Button>
      <Button variant="outline" size="icon" aria-label="Show in shop" disabled={!selected.length || busy} onClick={() => void bulk(selected.map(slug => ({ slug, status: 'Published' })), `${selected.length} now visible`)}><Eye /></Button>
      <Button variant="outline" size="icon" aria-label="Hide from shop" disabled={!selected.length || busy} onClick={() => void bulk(selected.map(slug => ({ slug, status: 'Draft' })), `${selected.length} hidden`)}><EyeOff /></Button>
      <Button variant="outline" size="icon" aria-label="Delete" disabled={!selected.length} onClick={() => setDialog('delete')}><Trash2 /></Button>
    </div>}
    {dialog === 'price' && <BulkPrice products={chosen} busy={busy} onClose={() => setDialog(null)} onApply={changes => void bulk(changes, `${changes.length} prices changed`)} />}
    <Dialog open={dialog === 'delete'} onOpenChange={o => { if (!o) setDialog(null); }}><DialogContent className="ad-dialog"><DialogTitle>Delete {selected.length} {selected.length === 1 ? 'product' : 'products'}?</DialogTitle><DialogDescription>They are removed for good, with their photos. To take them off the shop for now, hide them instead.</DialogDescription><div className="ad-dialog-actions"><Button variant="outline" onClick={() => setDialog(null)}>Keep</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}><Trash2 /> Delete</Button></div></DialogContent></Dialog>
  </>;
}

function PriceCell({ product, onSave }: { product: AdminProduct; onSave: (price: string) => Promise<boolean> }) {
  const { amount, unit } = splitPrice(product.price);
  const [value, setValue] = useState<string | null>(null);
  if (value === null) return <button type="button" className="ad-price" aria-label={`Change price of ${product.name}, now ${product.price}`} onClick={() => setValue(String(amount ?? ''))}><b>₹{amount?.toLocaleString('en-IN') ?? '?'}</b>{unit && <small>/ {unit}</small>}</button>;
  function submit(e: FormEvent) {
    e.preventDefault();
    const next = Number(value);
    setValue(null);
    if (next > 0 && next !== amount) void onSave(joinPrice(next, unit));
  }
  return <form className="ad-price-edit" onSubmit={submit}><span>₹</span><input autoFocus type="number" inputMode="decimal" min="1" step="any" required aria-label={`New price for ${product.name}`} value={value} onFocus={e => e.target.select()} onChange={e => setValue(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setValue(null); }} /><button type="submit" aria-label="Save price"><Check size={18} /></button><button type="button" aria-label="Cancel" onClick={() => setValue(null)}><X size={18} /></button></form>;
}

function BulkPrice({ products, busy, onApply, onClose }: { products: AdminProduct[]; busy: boolean; onApply: (changes: Change[]) => void; onClose: () => void }) {
  const [up, setUp] = useState(true);
  const [kind, setKind] = useState<PriceChange['kind']>('percent');
  const [value, setValue] = useState('5');
  const [roundTo, setRoundTo] = useState<PriceChange['roundTo']>(5);
  const changes = products.map(p => ({ slug: p.slug, name: p.name, from: p.price, price: changePrice(p.price, { kind, value: (up ? 1 : -1) * (Number(value) || 0), roundTo }) })).filter(c => c.price !== c.from);
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}><DialogContent className="ad-dialog"><DialogTitle>Change {products.length} prices</DialogTitle><DialogDescription>Check the new prices below before you save.</DialogDescription>
    <div className="ad-bulk-row"><div className="ad-segment" role="group" aria-label="Direction"><button type="button" aria-pressed={up} onClick={() => setUp(true)}>Increase</button><button type="button" aria-pressed={!up} onClick={() => setUp(false)}>Decrease</button></div>
      <div className="ad-segment" role="group" aria-label="By"><button type="button" aria-pressed={kind === 'percent'} onClick={() => setKind('percent')}>%</button><button type="button" aria-pressed={kind === 'rupees'} onClick={() => setKind('rupees')}>₹</button></div></div>
    <div className="ad-bulk-row"><label>By how much<input type="number" inputMode="decimal" min="0" step="any" value={value} onChange={e => setValue(e.target.value)} /></label>
      <label>Round to<select value={roundTo} onChange={e => setRoundTo(Number(e.target.value) as PriceChange['roundTo'])}><option value={1}>₹1</option><option value={5}>₹5</option><option value={10}>₹10</option></select></label></div>
    <ul className="ad-preview">{changes.map(c => <li key={c.slug}><span>{c.name}</span><s>₹{splitPrice(c.from).amount?.toLocaleString('en-IN')}</s><b>₹{splitPrice(c.price).amount?.toLocaleString('en-IN')}</b></li>)}</ul>
    {changes.length < products.length && <p className="ad-hint">{products.length - changes.length} stay the same after rounding.</p>}
    <div className="ad-dialog-actions"><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={busy || !changes.length} onClick={() => onApply(changes.map(({ slug, price }) => ({ slug, price })))}>{busy ? 'Saving…' : `Save ${changes.length} prices`}</Button></div>
  </DialogContent></Dialog>;
}
