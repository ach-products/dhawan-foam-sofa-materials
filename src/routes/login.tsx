import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { isValidMobile, setDemoPhone } from '@/lib/mock-auth';
import { sendOtp, verifyOtp } from '@/lib/otp.functions';
import { LOGIN_DONE_MS, LoginStage, type LoginState } from '@/components/login-stage';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/login')({
  head: () => ({ meta: [
    { title: 'Login with mobile | Dhawan Foam & Sofa Materials' },
    { name: 'description', content: 'Sign in to Dhawan Foam & Sofa Materials with your mobile number and a one-time code.' },
    { property: 'og:title', content: 'Mobile login | Dhawan Foam' },
    { property: 'og:description', content: 'Sign in with your mobile number and OTP.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState('');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [sent, setSent] = useState(false);
  const [state, setState] = useState<LoginState>('idle');
  const [error, setError] = useState('');
  const phone = `+91${mobile}`;
  const busy = state === 'busy' || state === 'done';

  function fail(message: string) { setState('error'); setError(message); }
  const offline = 'Could not reach the server. Check your internet and try again.';
  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidMobile(mobile)) return fail('Enter a valid 10-digit mobile number.');
    setState('busy'); setError('');
    try {
      const result = await sendOtp({ data: { mobile } });
      if (!result.sent) return fail(result.error ?? 'Could not send the OTP. Please try again.');
      setToken(result.token); setSent(true); setState('idle');
    } catch { fail(offline); }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setState('busy'); setError('');
    try {
      const result = await verifyOtp({ data: { mobile, otp: code, token } });
      if (!result.verified) return fail(result.error ?? 'Incorrect OTP. Please try again.');
    } catch { return fail(offline); }
    setState('done');
    await new Promise(resolve => setTimeout(resolve, LOGIN_DONE_MS));
    setDemoPhone(phone); void navigate({ to: '/', replace: true });
  }

  return <LoginStage embedded state={state} title={sent ? 'Enter your code' : 'Login'} text={sent ? `We sent it by SMS to ${phone}.` : 'See rates and send enquiries. We text you a one-time code.'}>
    {!sent ? <form key="mobile" className="login-form" onSubmit={handleSendOtp}>
      <label>Mobile number<span className="login-phone"><b>+91</b><input inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="98765 43210" value={mobile} onChange={e => setMobile(e.target.value.replace(/\D/g, ''))} /></span></label>
      {error && <p role="alert" className="login-error">{error}</p>}
      <Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send code'}</Button>
    </form> : <form key="code" className="login-form" onSubmit={verify}>
      <label>Code<input className="login-code" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} /></label>
      {error && <p role="alert" className="login-error">{error}</p>}
      <Button type="submit" disabled={busy || code.length < 4}>{state === 'done' ? 'Welcome' : busy ? 'Checking…' : 'Verify and login'}</Button>
      <Button type="button" variant="link" disabled={busy} onClick={() => { setSent(false); setCode(''); setError(''); setState('idle'); }}>Change number</Button>
    </form>}
  </LoginStage>;
}
