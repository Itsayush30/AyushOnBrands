import { useEffect, useState } from 'react';

export default function AuthModal({ initialMode, reason, onLogin, onSignup, onSuccess, close }) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [close]);

  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });
  const switchTo = (m) => { setMode(m); setErr(''); };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (signup) {
      if (f.password.length < 8) return setErr('Password must be at least 8 characters.');
      if (f.password !== f.confirm) return setErr('The two passwords do not match.');
    }
    setBusy(true);
    try {
      if (signup) await onSignup({ name: f.name, email: f.email, password: f.password });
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
      <div className="mb am" role="dialog" aria-modal="true" aria-label={signup ? 'Sign up' : 'Log in'}>
        <button className="mx" onClick={close} aria-label="Close">×</button>
        <h3>{signup ? 'Create your account' : 'Welcome back'}</h3>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={!signup} className={!signup ? 'on' : ''} onClick={() => switchTo('login')}>Log in</button>
          <button type="button" role="tab" aria-selected={signup} className={signup ? 'on' : ''} onClick={() => switchTo('signup')}>Sign up</button>
        </div>
        {reason && <p className="ar">{reason}</p>}
        <form onSubmit={submit}>
          {signup && (
            <label>Name
              <input value={f.name} onChange={set('name')} maxLength={60} required autoComplete="name" autoFocus placeholder="Your name (shown on comments)" />
            </label>
          )}
          <label>Email
            <input type="email" value={f.email} onChange={set('email')} maxLength={120} required autoComplete="email" autoFocus={!signup} placeholder="you@example.com" />
          </label>
          <label>Password
            <input type="password" value={f.password} onChange={set('password')} maxLength={72} required
              autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 8 characters' : 'Your password'} />
          </label>
          {signup && (
            <label>Confirm password
              <input type="password" value={f.confirm} onChange={set('confirm')} maxLength={72} required autoComplete="new-password" placeholder="Re-enter password" />
            </label>
          )}
          {err && <p className="er" role="alert">{err}</p>}
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
        </form>
        <p className="sw">
          {signup ? 'Already have an account? ' : 'New here? '}
          <button type="button" className="lk" onClick={() => switchTo(signup ? 'login' : 'signup')}>{signup ? 'Log in' : 'Sign up'}</button>
        </p>
      </div>
    </div>
  );
}
