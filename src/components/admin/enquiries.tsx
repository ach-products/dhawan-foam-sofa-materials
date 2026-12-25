import { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Image, Inbox, MessageCircle, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { QuoteDialog } from '@/components/admin/quote-dialog';
import type { Admin } from '@/components/admin/use-admin';
import { formatINR, primaryImage } from '@/lib/catalogue';
import { displayPhoto } from '@/lib/photo-url';
import { quantityLabel } from '@/lib/price-edit';
import { ENQUIRY_STATUSES, NEXT_STEP, lineTotal, timeAgo, whatsappLink, type Enquiry } from '@/lib/enquiry';

const STEPS: Enquiry['status'][] = ENQUIRY_STATUSES.filter(s => s !== 'Cancelled');

export function StatusPill({ status }: { status: string }) { return <span className={`ad-pill is-${status.toLowerCase()}`}>{status}</span>; }

export function EnquiryRow({ enquiry, onOpen }: { enquiry: Enquiry; onOpen: () => void }) {
  return <button type="button" className={enquiry.status === 'New' ? 'ad-enquiry is-unread' : 'ad-enquiry'} onClick={onOpen}>
    <span><strong>{enquiry.name || enquiry.phone}</strong><small>{timeAgo(enquiry.createdAt)}, {enquiry.items.length} {enquiry.items.length === 1 ? 'item' : 'items'}</small></span>
    <span className="ad-enquiry-end"><b>{formatINR(enquiry.total)}</b><StatusPill status={enquiry.status} /></span>
    <ChevronRight size={18} />
  </button>;
}

export function EnquiriesView({ admin, openId, onOpen, onBack }: { admin: Admin; openId?: string | undefined; onOpen: (id: string) => void; onBack: () => void }) {
  const [filter, setFilter] = useState<string>('Open');
  const open = admin.enquiries.find(e => e.id === openId);
  if (open) return <EnquiryDetail key={open.id} admin={admin} enquiry={open} onBack={onBack} />;
  const isOpen = (e: Enquiry) => !['Done', 'Cancelled'].includes(e.status);
  const list = admin.enquiries.filter(e => (filter === 'Open' ? isOpen(e) : filter === 'All' || e.status === filter));
  const count = (f: string) => admin.enquiries.filter(e => (f === 'Open' ? isOpen(e) : f === 'All' || e.status === f)).length;
  return <>
    <h1>Enquiries</h1>
    <div className="ad-chips" role="group" aria-label="Show enquiries">{['Open', ...ENQUIRY_STATUSES, 'All'].map(f => <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f} <small>{count(f)}</small></button>)}</div>
    {list.length ? <div className="ad-list">{list.map(e => <EnquiryRow key={e.id} enquiry={e} onOpen={() => onOpen(e.id)} />)}</div>
      : <div className="ad-empty"><Inbox /><h2>{filter === 'Open' ? 'No open enquiries' : 'Nothing here'}</h2><p>New enquiries from the website appear here by themselves.</p></div>}
  </>;
}

function EnquiryDetail({ admin, enquiry, onBack }: { admin: Admin; enquiry: Enquiry; onBack: () => void }) {
  const [quoting, setQuoting] = useState(false);
  const [note, setNote] = useState(enquiry.adminNote);
  useEffect(() => { scrollTo(0, 0); }, []);
  const next = NEXT_STEP[enquiry.status];
  // Older enquiries were saved without names or prices, so fill those from the product.
  const full: Enquiry = { ...enquiry, items: enquiry.items.map(i => { const p = admin.products.find(x => x.slug === i.slug); return { ...i, name: i.name || p?.name || i.slug, price: i.price || p?.price || '' }; }) };
  const whatsapp = whatsappLink(full);
  async function move(status: Enquiry['status']) {
    const before = enquiry.status;
    if (await admin.changeEnquiry(enquiry, { status })) admin.notify(`Moved to ${status}`, { undo: () => void admin.changeEnquiry({ ...enquiry, status }, { status: before }) });
  }
  return <div className="ad-detail">
    <button type="button" className="ad-back" onClick={onBack}><ChevronLeft size={20} /> Enquiries</button>
    <header className="ad-detail-head"><div><h1>{enquiry.name || enquiry.phone}</h1><p>{enquiry.name && <>{enquiry.phone}<br /></>}{new Date(enquiry.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p></div><StatusPill status={enquiry.status} /></header>
    {enquiry.status !== 'Cancelled' && <div className="ad-steps" role="group" aria-label="Enquiry progress">{STEPS.map((step, i) => <button key={step} type="button" className={i <= STEPS.indexOf(enquiry.status) ? 'is-past' : ''} aria-current={step === enquiry.status ? 'step' : undefined} onClick={() => { if (step !== enquiry.status) void move(step); }}><i>{i < STEPS.indexOf(enquiry.status) || enquiry.status === 'Done' ? <Check size={16} /> : i + 1}</i>{step}</button>)}</div>}
    <div className="ad-contact">
      <Button asChild variant="outline"><a href={`tel:${enquiry.phone.replace(/[^\d+]/g, '')}`} onClick={() => setQuoting(true)}><Phone /> Call</a></Button>
      <Button variant="outline" onClick={() => setQuoting(true)}><MessageCircle /> WhatsApp</Button>
    </div>
    <Button variant="outline" className="ad-quote-open" onClick={() => setQuoting(true)}><Image /> Estimate picture with prices</Button>
    {quoting && <QuoteDialog admin={admin} enquiry={full} whatsapp={whatsapp} onClose={() => setQuoting(false)} />}
    {enquiry.message && <section className="ad-card"><h2>Customer message</h2><p>{enquiry.message}</p></section>}
    <section className="ad-card"><h2>Items</h2>
      <ul className="ad-lines">{full.items.map(line => {
        const product = admin.products.find(p => p.slug === line.slug);
        return <li key={line.slug}>{product && <img src={displayPhoto(primaryImage(product), 640)} alt="" loading="lazy" />}<div><strong>{line.name}</strong><small>{line.price || 'Price not saved'}</small></div><div className="ad-line-end"><b>{quantityLabel(line.quantity, line.price)}</b><small>{line.price ? formatINR(lineTotal(line)) : ''}</small></div></li>;
      })}</ul>
      <p className="ad-total"><span>Total</span><strong>{formatINR(enquiry.total)}</strong></p>
    </section>
    <section className="ad-card"><h2>Your note</h2>
      <Textarea rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Delivery date, discount agreed, address" aria-label="Your note" />
      {note !== enquiry.adminNote && <Button variant="outline" onClick={async () => { if (await admin.changeEnquiry(enquiry, { adminNote: note })) admin.notify('Note saved'); }}>Save note</Button>}
    </section>
    {enquiry.status === 'Cancelled' ? <Button variant="outline" onClick={() => void move('New')}>Open this enquiry again</Button> : enquiry.status !== 'Done' && <Button variant="outline" className="is-danger" onClick={() => void move('Cancelled')}>Cancel enquiry</Button>}
    {next && <div className="ad-actionbar"><Button onClick={() => void move(next.to)}><Check /> {next.label}</Button></div>}
  </div>;
}
