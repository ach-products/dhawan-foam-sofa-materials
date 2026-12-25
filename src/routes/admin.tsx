import { useEffect } from 'react';
import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router';
import { House, Inbox, Layers3, Menu, Package, Plus, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EnquiriesView } from '@/components/admin/enquiries';
import { GuideView } from '@/components/admin/guide';
import { HomeView } from '@/components/admin/home';
import { ImportView } from '@/components/admin/import';
import { MoreView } from '@/components/admin/more';
import { ProductEditor } from '@/components/admin/product-editor';
import { ProductsView, listMemory } from '@/components/admin/products';
import { useAdmin } from '@/components/admin/use-admin';

const VIEWS = ['home', 'enquiries', 'products', 'more', 'guide', 'import'] as const;
type AdminSearch = { view?: (typeof VIEWS)[number]; enquiry?: string; category?: string; show?: string; edit?: string; copy?: string; select?: string };
const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

export const Route = createFileRoute('/admin')({
  // Every screen has its own address, so the phone's back button steps back inside the app.
  validateSearch: (search: Record<string, unknown>): AdminSearch => {
    const view = VIEWS.find(v => v === search['view']);
    const rest = { enquiry: text(search['enquiry']), category: text(search['category']), show: text(search['show']), edit: text(search['edit']), copy: text(search['copy']), select: text(search['select']) };
    return { ...(view ? { view } : {}), ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v)) };
  },
  head: () => ({
    meta: [{ title: 'Dhawan Admin' }, { name: 'robots', content: 'noindex' }],
    links: [{ rel: 'manifest', href: '/admin.webmanifest' }],
  }),
  component: AdminPanel,
});

function AdminPanel() {
  const admin = useAdmin();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const openList = (next: AdminSearch) => { listMemory.query = ''; listMemory.limit = 40; go(next); };
  const go = (next: AdminSearch, replace = false) => void navigate({ to: '/admin', search: next, replace });
  const back = (fallback: AdminSearch) => (router.history.canGoBack() ? router.history.back() : go(fallback, true));
  const view = search.view ?? 'home';
  const waiting = admin.enquiries.filter(e => e.status === 'New').length;
  const editing = search.edit && search.edit !== 'new' ? admin.products.find(p => p.slug === search.edit) : undefined;
  const copyOf = search.copy ? admin.products.find(p => p.slug === search.copy) : undefined;
  useEffect(() => { document.title = waiting ? `(${waiting}) Dhawan Admin` : 'Dhawan Admin'; }, [waiting, search]);

  const tabs = [{ view: 'home', label: 'Home', icon: House }, { view: 'enquiries', label: 'Enquiries', icon: Inbox }, { view: 'products', label: 'Products', icon: Package }, { view: 'more', label: 'More', icon: Menu }] as const;
  return <div className="ad-app">
    <nav className="ad-nav" aria-label="Admin">
      <span className="ad-brand"><Layers3 strokeWidth={1.5} /> Dhawan</span>
      {tabs.map(({ view: v, label, icon: Icon }) => <button key={v} type="button" className={`ad-tab is-${v}`} aria-current={view === v && !search.edit ? 'page' : undefined} onClick={() => openList(v === 'home' ? {} : { view: v })}><span className="ad-tab-icon"><Icon />{v === 'enquiries' && waiting > 0 && <b>{waiting}</b>}</span>{label}</button>)}
      <button type="button" className="ad-tab is-add" aria-label="Add product" onClick={() => go({ view: 'products', edit: 'new' })}><span className="ad-tab-icon"><Plus /></span>Add</button>
    </nav>
    <main className="ad-main" key={`${view}${search.enquiry ?? ''}${search.edit ?? ''}`}>
      {admin.state === 'loading' ? <div className="ad-loading" role="status" aria-label="Loading"><span className="skeleton" />{[1, 2, 3, 4, 5].map(n => <span key={n} className="skeleton" />)}</div>
        : admin.state === 'failed' ? <div className="ad-empty"><RefreshCw /><h2>Could not load your shop</h2><p>Check your internet connection and try again.</p><Button onClick={() => void admin.load()}>Try again</Button></div>
        : search.edit && (search.edit === 'new' || editing) ? <ProductEditor key={`${search.edit}-${search.copy ?? ''}`} admin={admin} product={editing} copyOf={copyOf} onDone={() => back({ view: 'products' })} onImport={() => go({ view: 'import' })} onCopy={slug => go({ view: 'products', edit: 'new', copy: slug })} />
        : view === 'enquiries' ? <EnquiriesView admin={admin} openId={search.enquiry} onOpen={id => go({ view: 'enquiries', enquiry: id })} onBack={() => back({ view: 'enquiries' })} />
        : view === 'products' ? <ProductsView key={search.select ?? ''} startSelecting={!!search.select} admin={admin} category={search.category ?? ''} show={search.show ?? ''}
            onCategory={category => go({ view: 'products', ...(category ? { category } : {}), ...(search.show ? { show: search.show } : {}) }, true)}
            onShow={show => go({ view: 'products', ...(search.category ? { category: search.category } : {}), ...(show ? { show } : {}) }, true)}
            onEdit={slug => go({ ...search, edit: slug })} />
        : view === 'more' ? <MoreView admin={admin} onGuide={() => go({ view: 'guide' })} onImport={() => go({ view: 'import' })} />
        : view === 'import' ? <ImportView admin={admin} onBack={() => back({ view: 'more' })} onDone={() => go({ view: 'products' }, true)} />
        : view === 'guide' ? <GuideView onBack={() => back({})} />
        : <HomeView admin={admin} onAdd={() => go({ view: 'products', edit: 'new' })} onPrices={() => openList({ view: 'products', select: 'yes' })} onGuide={() => go({ view: 'guide' })} onEnquiries={() => go({ view: 'enquiries' })} onEnquiry={id => go({ view: 'enquiries', enquiry: id })} onProducts={show => openList({ view: 'products', ...(show ? { show } : {}) })} />}
    </main>
    {admin.toast && <div key={admin.toast.id} role="status" className={admin.toast.bad ? 'ad-toast is-bad' : 'ad-toast'}><span>{admin.toast.text}</span>{admin.toast.undo && <button type="button" onClick={() => { admin.toast?.undo?.(); admin.setToast(null); }}>Undo</button>}<button type="button" aria-label="Dismiss" onClick={() => admin.setToast(null)}><X size={18} /></button></div>}
  </div>;
}
