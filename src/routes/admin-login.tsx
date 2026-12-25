import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { adminLogin } from '@/lib/admin-auth.functions';
import { LOGIN_DONE_MS, LoginStage, type LoginState } from '@/components/login-stage';
import { setAdminToken } from '@/lib/admin-session';

export const Route = createFileRoute('/admin-login')({
  head: () => ({ meta: [{ title: 'Admin login | Dhawan Foam & Sofa Materials' }, { name: 'robots', content: 'noindex' }], links: [{ rel: 'manifest', href: '/admin.webmanifest' }] }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState<LoginState>('idle');
  const [error, setError] = useState('');

  function fail(message: string) { setState('error'); setError(message); }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('busy'); setError('');
    let result: Awaited<ReturnType<typeof adminLogin>>;
    try { result = await adminLogin({ data: { username: username.trim(), password } }); }
    catch { return fail('Could not reach the server. Check your internet and try again.'); }
    if (!result.ok) return fail(result.error);
    setState('done');
    await new Promise(resolve => setTimeout(resolve, LOGIN_DONE_MS));
    setAdminToken(result.token, result.exp);
    const saved = sessionStorage.getItem('admin-return');
    sessionStorage.removeItem('admin-return');
    void navigate({ to: '/admin', search: saved ? Object.fromEntries(new URLSearchParams(saved)) : {}, replace: true });
  }

  const busy = state === 'busy' || state === 'done';
  return <LoginStage state={state} title="Admin login" text="Manage products, prices and enquiries.">
    <form onSubmit={submit} className="login-form">
      <label>Username<Input required autoComplete="username" autoCapitalize="none" value={username} onChange={e => setUsername(e.target.value)} /></label>
      <label>Password<span className="login-password"><Input required type={visible ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /><button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={20} /> : <Eye size={20} />}</button></span></label>
      {error && <p role="alert" className="login-error">{error}</p>}
      <Button type="submit" disabled={busy || !username || !password}>{state === 'done' ? 'Welcome' : busy ? 'Signing in…' : 'Sign in'}</Button>
    </form>
  </LoginStage>;
}
