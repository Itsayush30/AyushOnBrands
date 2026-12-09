import { useEffect, useState } from 'react';

export default function AuthModal({ initialMode, reason, onLogin, onSignup, onSuccess, close }) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', subscribe: false });
  const [forgot, setForgot] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [close]);

  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });
  const switchTo = (m) => { setMode(m); setForgot(false); setErr(''); };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (forgot) {
      setBusy(true);
      try { const r = await fetch((import.meta.env.VITE_API_URL || '/api') + '/users/forgot-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.email }) }); const data = await r.json(); if (!r.ok) throw new Error(data.error || 'Unable to process request'); setErr(data.message || 'If an account exists, reset instructions have been sent.'); } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
      return;
    }
    if (signup) {
      if (f.password.length < 8) return setErr('Password must be at least 8 characters.');
      if (f.password !== f.confirm) return setErr('The two passwords do not match.');
    }
    setBusy(true);
    try {
      if (signup) await onSignup({ name: f.name, email: f.email, password: f.password, subscribe: f.subscribe });
      else await onLogin({ email: f.email, password: f.password });
      close();
      if (onSuccess) onSuccess();
    } catch (ex) {
      setErr(ex.message);
      setBusy(false);
    }
  };

  return (
    <div className="md" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="mb am" role="dialog" aria-modal="true" aria-label={forgot ? 'Forgot password' : signup ? 'Sign up' : 'Log in'}>
        <button className="mx" onClick={close} aria-label="Close">×</button>
        <h3>{forgot ? 'Reset your password' : signup ? 'Create your account' : 'Welcome back'}</h3>
        {!forgot && <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={!signup} className={!signup ? 'on' : ''} onClick={() => switchTo('login')}>Log in</button>
          <button type="button" role="tab" aria-selected={signup} className={signup ? 'on' : ''} onClick={() => switchTo('signup')}>Sign up</button>
        </div>}
        {reason && <p className="ar">{reason}</p>}
        {forgot && <p>Enter your account email. If it is registered, we will send you a secure reset link.</p>}
        <form onSubmit={submit}>
          {signup && (
            <label>Name
              <input value={f.name} onChange={set('name')} maxLength={60} required autoComplete="name" autoFocus placeholder="Your name" />
            </label>
          )}
          <label>Email
            <input type="email" value={f.email} onChange={set('email')} maxLength={120} required autoComplete="email" autoFocus={!signup} placeholder="you@example.com" />
          </label>
          {!forgot && <label>Password
            <input type="password" value={f.password} onChange={set('password')} maxLength={72} required
              autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 8 characters' : 'Your password'} />
          </label>}
          {signup && (
            <label>Confirm password
              <input type="password" value={f.confirm} onChange={set('confirm')} maxLength={72} required autoComplete="new-password" placeholder="Re-enter password" />
            </label>
          )}
          {signup && <label className="sub-consent"><input type="checkbox" checked={f.subscribe} onChange={e => setF({ ...f, subscribe: e.target.checked })} /> <span><strong>Subscribe to AyushOnBrands Insights</strong><small>Receive an email when a new article is published. You can unsubscribe at any time.</small></span></label>}
          {err && <p className="er" role="alert">{err}</p>}
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Please wait…' : forgot ? 'Send reset link' : signup ? 'Create account' : 'Log in'}</button>
        </form>
        {!signup && !forgot && <p className="sw"><button type="button" className="lk" onClick={() => { setForgot(true); setErr(''); }}>Forgot password?</button></p>}
        <p className="sw">{forgot ? 'Remembered it? ' : signup ? 'Already have an account? ' : 'New here? '}<button type="button" className="lk" onClick={() => { if (forgot) { setForgot(false); setErr(''); } else switchTo(signup ? 'login' : 'signup'); }}>{forgot ? 'Back to login' : signup ? 'Log in' : 'Sign up'}</button></p>
      </div>
    </div>
  );
}
