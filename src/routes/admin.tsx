import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Download, Eye, LayoutDashboard, Layers3, ListFilter, LogOut, Menu, Package, Pencil, Plus, Search, ShieldCheck, Tags, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AdminProductEditor } from '@/components/admin-product-editor';
import { AdminCategoryEditor } from '@/components/admin-category-editor';
import type { AdminProduct } from '@/lib/admin-catalogue';
import { listAllProducts, saveProduct, deleteProducts } from '@/lib/products.functions';
import { listCategories, saveCategory, deleteCategory, type Category } from '@/lib/categories.functions';
import { PLACEHOLDER_IMAGE, primaryImage, normalizeForSearch } from '@/lib/catalogue';
import { categoryStockImage } from '@/lib/product-content';
import { getAdminToken, setAdminToken } from '@/lib/admin-session';

export const Route = createFileRoute('/admin')({
  head: () => ({ meta: [{ title: 'Catalogue Admin | Dhawan Foam & Sofa Materials' }, { name: 'description', content: 'Dhawan Foam & Sofa Materials catalogue administration preview.' }, { property: 'og:title', content: 'Dhawan Catalogue Admin' }, { property: 'og:description', content: 'Product management preview for Dhawan Foam & Sofa Materials.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: AdminPanel,
});

type View = 'Overview' | 'Products' | 'Categories';
function AdminPanel() {
  const navigate = useNavigate();
  const [view, setView] = useState<View>('Overview');
  const [items, setItems] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All categories');
  const [status, setStatus] = useState('All statuses');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null);
  const [preview, setPreview] = useState<AdminProduct | null>(null);
  const [deleting, setDeleting] = useState<string[]>([]);
  const [editingCategory, setEditingCategory] = useState<Category | 'new' | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [categoryError, setCategoryError] = useState('');
  const [notice, setNotice] = useState('');
  const [menu, setMenu] = useState(false);
  const [sort, setSort] = useState('Recently updated');
  function logout() { setAdminToken(null); navigate({ to: '/admin-login' }); }
  function handleAuthError(error: unknown): string {
    const message = error instanceof Error ? error.message : 'Something went wrong.';
    if (message.includes('session has expired')) logout();
    return message;
  }
  async function refresh() {
    try {
      const [products, cats] = await Promise.all([listAllProducts({ data: { token: getAdminToken() } }), listCategories()]);
      setItems(products); setCategories(cats);
    } catch (error) { handleAuthError(error); }
  }
  useEffect(() => { refresh().finally(() => setLoading(false)); }, []);
  const published = items.filter(p => p.status === 'Published').length;
  const filtered = items.filter(p => normalizeForSearch(`${p.name} ${p.type} ${p.density} ${p.sizes}`).includes(normalizeForSearch(query)) && (category === 'All categories' || p.category === category) && (status === 'All statuses' || p.status === status));
  const sorted = sort === 'Name A–Z' ? [...filtered].sort((a, b) => a.name.localeCompare(b.name)) : filtered;
  const pages = Math.max(1, Math.ceil(sorted.length / 6));
  const currentPage = Math.min(page, pages);
  const shown = sorted.slice((currentPage - 1) * 6, currentPage * 6);
  function changeView(next: View) { setView(next); setMenu(false); setSelected([]); }
  function exportProducts() { const rows = [['Name', 'Category', 'Type', 'Price', 'Specification', 'Sizes', 'Status'], ...items.map(p => [p.name, p.category, p.type, p.price, p.density, p.sizes, p.status])]; const url = URL.createObjectURL(new Blob([rows.map(row => row.map(cell => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n')], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = 'dhawan-products.csv'; a.click(); URL.revokeObjectURL(url); }
  function openProducts(c = 'All categories', s = 'All statuses') { setCategory(c); setStatus(s); setQuery(''); setPage(1); changeView('Products'); }
  async function saveCategoryEdit(next: Category) {
    try {
      const originalName = editingCategory !== 'new' ? editingCategory?.name : undefined;
      const token = getAdminToken();
      await saveCategory({ data: originalName ? { category: next, originalName, token } : { category: next, token } });
      setEditingCategory(null);
      setNotice(originalName ? 'Category updated.' : 'Category added.');
      await refresh();
      return undefined;
    } catch (error) { return handleAuthError(error); }
  }
  async function confirmDeleteCategory() {
    if (!deletingCategory) return;
    try {
      await deleteCategory({ data: { name: deletingCategory.name, token: getAdminToken() } });
      setDeletingCategory(null);
      setNotice('Category removed.');
      await refresh();
    } catch (error) { setCategoryError(handleAuthError(error)); }
  }
  return <div className="admin-app">
    <aside className={`admin-sidebar ${menu ? 'is-open' : ''}`}><Link to="/" className="brand"><Layers3 strokeWidth={1.5} /><span>dhawan<span className="brand-small">FOAM & SOFA MATERIALS</span></span></Link><div className="admin-workspace"><span className="admin-workspace-icon"><Package size={17} /></span><div><strong>Catalogue workspace</strong><span>Administration</span></div></div><span className="admin-nav-label">WORKSPACE</span><nav aria-label="Admin navigation">{([{ label: 'Overview', icon: LayoutDashboard }, { label: 'Products', icon: Package }, { label: 'Categories', icon: Tags }] as const).map(({ label, icon: Icon }) => <Button key={label} variant="ghost" className={view === label ? 'admin-nav active' : 'admin-nav'} onClick={() => changeView(label)}><Icon /><span>{label}</span>{label === 'Products' && <small>{items.length}</small>}</Button>)}</nav><div className="admin-sidebar-bottom"><Button variant="outline" asChild><Link to="/">View catalogue <ArrowUpRight /></Link></Button><Button variant="ghost" onClick={logout}><LogOut size={15} /> Log out</Button><div className="admin-account"><span>DF</span><div><strong>Dhawan Admin</strong><small>Administrator</small></div><ShieldCheck size={17} /></div></div></aside>
    {menu && <Button variant="ghost" className="admin-mobile-overlay" aria-label="Close navigation" onClick={() => setMenu(false)} />}
    <div className="admin-main"><header className="admin-topbar"><div><Button className="admin-menu" variant="ghost" size="icon" aria-label="Open navigation" onClick={() => setMenu(!menu)}><Menu /></Button><span>Workspace <ChevronRight size={13} /> <strong>{view}</strong></span></div></header>
    <main className="admin-content"><div className="admin-heading"><div><span className="eyebrow">CATALOGUE MANAGEMENT</span><h1>{view === 'Overview' ? 'Catalogue overview' : view === 'Products' ? 'Products' : 'Categories'}</h1><p>{view === 'Overview' ? 'Your collection, at a glance.' : view === 'Products' ? 'Foam, upholstery and furniture materials.' : 'Every material in its collection.'}</p></div><div className="admin-heading-actions">{view === 'Categories' ? <Button onClick={() => setEditingCategory('new')}><Plus /> Add category</Button> : <><Button variant="outline" onClick={exportProducts}><Download /> Export</Button><Button onClick={() => setEditing('new')}><Plus /> Add product</Button></>}</div></div>
    {notice && <div role="status" className="admin-notice"><span>{notice}</span><Button variant="ghost" size="icon" aria-label="Dismiss notification" onClick={() => setNotice('')}><X /></Button></div>}
    {loading && <div className="admin-demo-note"><ShieldCheck size={16} /><span>Loading products…</span></div>}
    {view === 'Overview' && <><div className="admin-stats">{[{ label: 'Total products', value: items.length, icon: Package, detail: `Across ${categories.length} collections`, click: () => openProducts() }, { label: 'Published', value: published, icon: Eye, detail: 'Ready for the catalogue', click: () => openProducts('All categories', 'Published') }, { label: 'Drafts', value: items.length - published, icon: Pencil, detail: 'Awaiting publication', click: () => openProducts('All categories', 'Draft') }, { label: 'Bulk favourites', value: items.filter(p => p.tag === 'BULK FAVOURITE').length, icon: Layers3, detail: 'Highlighted in the collection', click: () => openProducts() }].map(s => <Button variant="outline" className="admin-stat" key={s.label} onClick={s.click}><span className="admin-stat-label">{s.label}<s.icon size={17} /></span><strong>{s.value.toString().padStart(2, '0')}</strong><small>{s.detail}</small></Button>)}</div><div className="admin-section-heading"><h2>Collections</h2><Button variant="link" onClick={() => changeView('Categories')}>View categories <ArrowUpRight /></Button></div><div className="admin-collections">{categories.map((c, index) => <div className="admin-collection" key={c.name}><img src={c.image || categoryStockImage(c.name) || PLACEHOLDER_IMAGE} alt={c.name} /><div><span className="eyebrow">COLLECTION {String(index + 1).padStart(2, '0')}</span><h3>{c.name}</h3><p>{items.filter(p => p.category === c.name).length} products <span>·</span> {items.filter(p => p.category === c.name && p.status === 'Published').length} published</p><Button variant="link" onClick={() => openProducts(c.name)}>Manage collection <ArrowUpRight /></Button></div></div>)}</div></>}
    {view === 'Categories' ? <div className="admin-category-list">{categories.map(c => <article key={c.name}><img src={c.image || categoryStockImage(c.name) || PLACEHOLDER_IMAGE} alt={c.name} className="admin-category-image" /><div><Tags /><h2>{c.name}</h2><p>{c.description}</p></div><strong>{items.filter(p => p.category === c.name).length} products</strong><div className="admin-category-actions"><Button variant="outline" onClick={() => openProducts(c.name)}>Manage products <ArrowUpRight /></Button><Button variant="ghost" size="icon" title="Edit category" aria-label={`Edit ${c.name}`} onClick={() => setEditingCategory(c)}><Pencil /></Button><Button variant="ghost" size="icon" title="Delete category" aria-label={`Delete ${c.name}`} onClick={() => { setCategoryError(''); setDeletingCategory(c); }}><Trash2 /></Button></div></article>)}{categories.length === 0 && !loading && <div className="admin-empty"><Tags size={30} /><h3>No categories yet</h3><Button variant="outline" onClick={() => setEditingCategory('new')}>Add a category</Button></div>}</div> : <>
    <div className="admin-section-heading"><h2>{view === 'Overview' ? 'Product register' : 'All products'} <span>{filtered.length}</span></h2>{view === 'Overview' && <Button variant="link" onClick={() => openProducts()}>Manage all products <ArrowUpRight /></Button>}</div>
    <div className="admin-table-tools"><div className="admin-search"><Search size={16} /><input aria-label="Search admin products" placeholder="Search products..." value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} /></div><div className="admin-table-filters"><ListFilter size={15} /><select aria-label="Filter category" value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}><option>All categories</option>{categories.map(c => <option key={c.name}>{c.name}</option>)}</select><select aria-label="Filter status" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option>All statuses</option><option>Published</option><option>Draft</option></select><select aria-label="Sort admin products" value={sort} onChange={e => setSort(e.target.value)}><option>Recently updated</option><option>Name A–Z</option></select></div></div>
    {selected.length > 0 && <div className="admin-selection"><span>{selected.length} selected</span><Button variant="ghost" size="sm" onClick={async () => { const token = getAdminToken(); const targets = items.filter(p => selected.includes(p.slug)); try { await Promise.all(targets.map(p => saveProduct({ data: { product: { ...p, status: 'Published' }, originalSlug: p.slug, token } }))); setSelected([]); setNotice('Selected products published.'); refresh(); } catch (error) { setNotice(handleAuthError(error)); } }}>Publish</Button><Button variant="ghost" size="sm" onClick={async () => { const token = getAdminToken(); const targets = items.filter(p => selected.includes(p.slug)); try { await Promise.all(targets.map(p => saveProduct({ data: { product: { ...p, status: 'Draft' }, originalSlug: p.slug, token } }))); setSelected([]); setNotice('Selected products moved to drafts.'); refresh(); } catch (error) { setNotice(handleAuthError(error)); } }}>Move to drafts</Button><Button variant="ghost" size="icon" aria-label="Delete selected products" onClick={() => setDeleting(selected)}><Trash2 /></Button></div>}
    <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th><Checkbox aria-label="Select all visible products" checked={shown.length > 0 && shown.every(p => selected.includes(p.slug))} onCheckedChange={checked => setSelected(checked ? [...new Set([...selected, ...shown.map(p => p.slug)])] : selected.filter(slug => !shown.some(p => p.slug === slug)))} /></th><th>Product</th><th>Category</th><th>Specification</th><th>Status</th><th>Updated</th><th className="admin-actions-heading">Actions</th></tr></thead><tbody>{shown.map(p => <tr key={p.slug}><td><Checkbox aria-label={`Select ${p.name}`} checked={selected.includes(p.slug)} onCheckedChange={checked => setSelected(checked ? [...selected, p.slug] : selected.filter(s => s !== p.slug))} /></td><td><div className="admin-table-product"><img src={primaryImage(p)} alt={p.name} /><div><strong>{p.name}</strong><small>{p.type} · {p.price}</small></div></div></td><td><span className="admin-category-tag">{p.category}</span></td><td><div className="admin-spec"><span>{p.density}</span><small>{p.sizes}</small></div></td><td><span className={`admin-status ${p.status.toLowerCase()}`}><i />{p.status}</span></td><td className="admin-updated">{p.updated}</td><td><div className="admin-row-actions"><Button variant="ghost" size="icon" title="Preview product" aria-label={`Preview ${p.name}`} onClick={() => setPreview(p)}><Eye /></Button><Button variant="ghost" size="icon" title="Edit product" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil /></Button><Button variant="ghost" size="icon" title="Delete product" aria-label={`Delete ${p.name}`} onClick={() => setDeleting([p.slug])}><Trash2 /></Button></div></td></tr>)}</tbody></table>{shown.length === 0 && <div className="admin-empty"><Package size={30} /><h3>No products found</h3><Button variant="outline" onClick={() => { setQuery(''); setCategory('All categories'); setStatus('All statuses'); }}>Clear filters</Button></div>}</div>
    <div className="admin-pagination"><span>{sorted.length ? `${(currentPage - 1) * 6 + 1}–${Math.min(currentPage * 6, sorted.length)}` : '0'} of {sorted.length} products</span><div><Button variant="outline" size="icon" aria-label="Previous page" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></Button><span>{currentPage} / {pages}</span><Button variant="outline" size="icon" aria-label="Next page" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}><ChevronRight /></Button></div></div></>}
    <footer className="admin-footer"><span>Dhawan Foam & Sofa Materials</span><span>Catalogue workspace</span></footer></main></div>
    {editing && <AdminProductEditor key={editing === 'new' ? 'new' : editing.slug} product={editing === 'new' ? undefined : editing} categories={categories} onClose={() => setEditing(null)} onSave={async product => { try { const token = getAdminToken(); await saveProduct({ data: editing === 'new' ? { product, token } : { product, originalSlug: editing.slug, token } }); setEditing(null); setSelected([]); setNotice('Product saved.'); await refresh(); openProducts(); return undefined; } catch (error) { return handleAuthError(error); } }} />}
    {editingCategory && <AdminCategoryEditor key={editingCategory === 'new' ? 'new' : editingCategory.name} category={editingCategory === 'new' ? undefined : editingCategory} onClose={() => setEditingCategory(null)} onSave={saveCategoryEdit} />}
    <Dialog open={deleting.length > 0} onOpenChange={open => { if (!open) setDeleting([]); }}><DialogContent><DialogTitle>Delete {deleting.length === 1 ? 'product' : `${deleting.length} products`}?</DialogTitle><DialogDescription>{deleting.length === 1 ? items.find(p => p.slug === deleting[0])?.name : 'The selected products'} will be permanently removed from the catalogue.</DialogDescription><div className="admin-form-actions"><Button variant="outline" onClick={() => setDeleting([])}>Cancel</Button><Button variant="destructive" onClick={async () => { try { await deleteProducts({ data: { slugs: deleting, token: getAdminToken() } }); setSelected([]); setDeleting([]); setNotice('Products removed.'); await refresh(); } catch (error) { setNotice(handleAuthError(error)); } }}><Trash2 /> Delete</Button></div></DialogContent></Dialog>
    <Dialog open={!!deletingCategory} onOpenChange={open => { if (!open) setDeletingCategory(null); }}><DialogContent><DialogTitle>Delete {deletingCategory?.name}?</DialogTitle><DialogDescription>This category will be permanently removed. Products already using it must be moved first.</DialogDescription>{categoryError && <p role="alert" className="text-destructive text-sm">{categoryError}</p>}<div className="admin-form-actions"><Button variant="outline" onClick={() => setDeletingCategory(null)}>Cancel</Button><Button variant="destructive" onClick={confirmDeleteCategory}><Trash2 /> Delete</Button></div></DialogContent></Dialog>
    <Dialog open={!!preview} onOpenChange={open => { if (!open) setPreview(null); }}><DialogContent className="admin-preview"><DialogTitle>Product preview</DialogTitle><DialogDescription>Catalogue preview</DialogDescription>{preview && <><img src={primaryImage(preview)} alt={preview.name} /><span className="eyebrow">{preview.category} / {preview.type}</span><h2>{preview.name}</h2><p>{preview.description}</p><dl><div><dt>Price</dt><dd>{preview.price}</dd></div><div><dt>{categories.find(c => c.name === preview.category)?.specification ?? 'Specification'}</dt><dd>{preview.density}</dd></div><div><dt>{categories.find(c => c.name === preview.category)?.size ?? 'Size'}</dt><dd>{preview.sizes}</dd></div><div><dt>Status</dt><dd>{preview.status}</dd></div></dl><Button variant="outline" onClick={() => { setEditing(preview); setPreview(null); }}><Pencil /> Edit product</Button></>}</DialogContent></Dialog>
  </div>;
}
