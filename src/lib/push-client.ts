import { getAdminToken } from '@/lib/admin-session';
import { getPushKey, removePushDevice, savePushDevice, sendTestPush } from '@/lib/push.functions';

export type AlertState = 'on' | 'off' | 'blocked' | 'unsupported';

const supported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// "/admin" also covers /admin-login, and keeps the worker away from the public shop.
const register = () => navigator.serviceWorker.register('/admin-sw.js', { scope: '/admin' });

function toBytes(key: string) {
  const raw = atob(key.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(key.length / 4) * 4, '='));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
async function current() { return supported() ? (await register()).pushManager.getSubscription() : null; }
async function save(subscription: PushSubscription) {
  const json = subscription.toJSON();
  await savePushDevice({ data: { token: getAdminToken(), device: navigator.userAgent.slice(0, 200), subscription: { endpoint: subscription.endpoint, keys: { p256dh: json.keys!['p256dh']!, auth: json.keys!['auth']! } } } });
}

export async function alertState(): Promise<AlertState> {
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  const subscription = await current();
  if (!subscription || Notification.permission !== 'granted') return 'off';
  await save(subscription);
  return 'on';
}
export async function turnOnAlerts(): Promise<AlertState> {
  if (!supported()) return 'unsupported';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'blocked' : 'off';
  const { key } = await getPushKey();
  if (!key) throw new Error('Alerts are not set up on the server yet.');
  await register();
  const registration = await navigator.serviceWorker.getRegistration('/admin');
  if (!registration?.active) await new Promise<void>(resolve => {
    const worker = registration?.installing ?? registration?.waiting;
    if (!worker) return resolve();
    worker.addEventListener('statechange', () => { if (worker.state === 'activated') resolve(); });
  });
  await save(await registration!.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key) }));
  return 'on';
}
export async function turnOffAlerts(): Promise<void> {
  const subscription = await current();
  if (!subscription) return;
  await removePushDevice({ data: { token: getAdminToken(), endpoint: subscription.endpoint } });
  await subscription.unsubscribe();
}
export async function testAlert(): Promise<boolean> {
  const subscription = await current();
  return !!subscription && (await sendTestPush({ data: { token: getAdminToken(), endpoint: subscription.endpoint } })).sent > 0;
}
