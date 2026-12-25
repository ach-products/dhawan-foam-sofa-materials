import { useEffect, useState } from 'react';
import { Bell, BellOff, ChevronRight, EyeOff, ImageOff, IndianRupee, Package, PlayCircle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EnquiryRow } from '@/components/admin/enquiries';
import { needsPhoto } from '@/components/admin/products';
import type { Admin } from '@/components/admin/use-admin';
import { formatINR } from '@/lib/catalogue';
import { alertState, testAlert, turnOffAlerts, turnOnAlerts, type AlertState } from '@/lib/push-client';

export function HomeView({ admin, onEnquiries, onEnquiry, onProducts, onAdd, onPrices, onGuide }: { onAdd: () => void; onPrices: () => void; onGuide: () => void; admin: Admin; onEnquiries: () => void; onEnquiry: (id: string) => void; onProducts: (show: string) => void }) {
  const waiting = admin.enquiries.filter(e => e.status === 'New');
  const hidden = admin.products.filter(p => p.status === 'Draft').length;
  const noPhoto = admin.products.filter(needsPhoto).length;
  const week = admin.enquiries.filter(e => e.status !== 'Cancelled' && Date.now() - new Date(e.createdAt).getTime() < 7 * 864e5);
  return <>
    <header className="ad-hero"><h1>{waiting.length ? `${waiting.length} new ${waiting.length === 1 ? 'enquiry' : 'enquiries'} to call` : 'No new enquiries'}</h1>
      <dl><div><dt>Enquiries, last 7 days</dt><dd>{week.length}</dd></div><div><dt>Their value</dt><dd>{formatINR(week.reduce((n, e) => n + e.total, 0))}</dd></div></dl></header>
    <div className="ad-quick"><button type="button" onClick={onAdd}><Plus />Add product</button><button type="button" onClick={onPrices}><IndianRupee />Change prices</button><button type="button" onClick={onGuide}><PlayCircle />How to use</button></div>
    <AlertCard admin={admin} promptOnly />
    {admin.enquiries.length > 0 && <section><div className="ad-section-head"><h2>{waiting.length ? 'Waiting for you' : 'Recent enquiries'}</h2><button type="button" onClick={onEnquiries}>See all</button></div>
      <div className="ad-list">{(waiting.length ? waiting : admin.enquiries).slice(0, 5).map(e => <EnquiryRow key={e.id} enquiry={e} onOpen={() => onEnquiry(e.id)} />)}</div></section>}
    <section><div className="ad-section-head"><h2>Your shop</h2></div><div className="ad-list">
      <button type="button" className="ad-link" onClick={() => onProducts('')}><Package size={20} /><span>All products</span><b>{admin.products.length}</b><ChevronRight size={18} /></button>
      {hidden > 0 && <button type="button" className="ad-link" onClick={() => onProducts('hidden')}><EyeOff size={20} /><span>Hidden from shop</span><b>{hidden}</b><ChevronRight size={18} /></button>}
      {noPhoto > 0 && <button type="button" className="ad-link" onClick={() => onProducts('photo')}><ImageOff size={20} /><span>Need a photo</span><b>{noPhoto}</b><ChevronRight size={18} /></button>}
    </div></section>
  </>;
}

export function AlertCard({ admin, promptOnly = false }: { admin: Admin; promptOnly?: boolean }) {
  const { notify, explain } = admin;
  const [state, setState] = useState<AlertState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { alertState().then(setState).catch(() => setState('off')); }, []);
  async function run(action: () => Promise<void>) { setBusy(true); try { await action(); } catch (error) { notify(explain(error), { bad: true }); } setBusy(false); }
  if (!state || (promptOnly && state !== 'off' && state !== 'blocked')) return null;
  const text = { on: 'This device gets an alert for every new enquiry.', off: 'Get an alert on this device the moment a customer sends an enquiry.', blocked: 'Alerts are blocked. Allow notifications for this app in your phone settings, then come back.', unsupported: 'This browser cannot show alerts. Use the Android app or Chrome.' }[state];
  return <section className="ad-alert">{state === 'on' ? <Bell /> : <BellOff />}<div><strong>{state === 'on' ? 'Enquiry alerts are on' : 'Enquiry alerts are off'}</strong><p>{text}</p>
    {state === 'off' && <Button disabled={busy} onClick={() => void run(async () => { const next = await turnOnAlerts(); setState(next); if (next === 'on') notify('Alerts are on'); })}>{busy ? 'Turning on…' : 'Turn on alerts'}</Button>}
    {state === 'on' && <div className="ad-alert-actions"><Button variant="outline" disabled={busy} onClick={() => void run(async () => { const sent = await testAlert(); notify(sent ? 'Test alert sent' : 'The test alert could not be sent. Turn alerts off and on again.', sent ? {} : { bad: true }); })}>Send a test</Button><Button variant="outline" disabled={busy} onClick={() => void run(async () => { await turnOffAlerts(); setState('off'); })}>Turn off</Button></div>}
  </div></section>;
}
