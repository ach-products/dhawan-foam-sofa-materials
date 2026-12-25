import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import type { AdminProduct } from '@/lib/admin-catalogue';
import { getAdminToken, setAdminToken } from '@/lib/admin-session';
import { listCategories, type Category } from '@/lib/categories.functions';
import { listEnquiries, updateEnquiry } from '@/lib/enquiries.functions';
import type { Enquiry } from '@/lib/enquiry';
import { listAllProducts } from '@/lib/products.functions';
import { turnOffAlerts } from '@/lib/push-client';

export type Toast = { id: number; text: string; bad?: boolean; undo?: () => void };

export function useAdmin() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = useCallback((text: string, options: Omit<Toast, 'id' | 'text'> = {}) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), text, ...options });
    timer.current = setTimeout(() => setToast(null), options.undo || options.bad ? 8000 : 3500);
  }, []);
  const logout = useCallback(async () => {
    await turnOffAlerts().catch(() => undefined);
    setAdminToken(null);
    void navigate({ to: '/admin-login' });
  }, [navigate]);
  const explain = useCallback((error: unknown): string => {
    const text = error instanceof Error ? error.message : 'Something went wrong. Try again.';
    if (text.includes('session has expired')) { setAdminToken(null); void navigate({ to: '/admin-login' }); }
    // Validation errors arrive as a JSON list of issues.
    if (text.startsWith('[')) { try { return JSON.parse(text)[0].message; } catch { return 'Check the details and try again.'; } }
    return /fetch|network/i.test(text) ? 'No internet connection. Nothing was saved.' : text;
  }, [navigate]);

  const reloadProducts = useCallback(async () => {
    const [p, c] = await Promise.all([listAllProducts({ data: { token: getAdminToken() } }), listCategories()]);
    setProducts(p); setCategories(c);
  }, []);
  const reloadEnquiries = useCallback(async () => { setEnquiries(await listEnquiries({ data: { token: getAdminToken() } })); }, []);
  const load = useCallback(async () => {
    setState('loading');
    try { await Promise.all([reloadProducts(), reloadEnquiries()]); setState('ready'); }
    catch (error) { explain(error); setState('failed'); }
  }, [explain, reloadEnquiries, reloadProducts]);

  useEffect(() => {
    void load();
    const poll = () => { if (document.visibilityState === 'visible') reloadEnquiries().catch(() => undefined); };
    const every = setInterval(poll, 30000);
    document.addEventListener('visibilitychange', poll);
    navigator.serviceWorker?.addEventListener('message', poll);
    return () => { clearInterval(every); document.removeEventListener('visibilitychange', poll); navigator.serviceWorker?.removeEventListener('message', poll); };
  }, [load, reloadEnquiries]);

  // Shows the change at once and puts it back if the server refuses it.
  const changeEnquiry = useCallback(async (enquiry: Enquiry, patch: Partial<Pick<Enquiry, 'status' | 'adminNote'>>) => {
    const next = { ...enquiry, ...patch };
    const put = (value: Enquiry) => setEnquiries(list => list.map(e => (e.id === value.id ? value : e)));
    put(next);
    try { await updateEnquiry({ data: { token: getAdminToken(), id: next.id, status: next.status, adminNote: next.adminNote } }); return true; }
    catch (error) { put(enquiry); notify(explain(error), { bad: true }); return false; }
  }, [explain, notify]);

  return { products, setProducts, categories, enquiries, state, toast, setToast, notify, explain, logout, load, reloadProducts, changeEnquiry };
}
export type Admin = ReturnType<typeof useAdmin>;
