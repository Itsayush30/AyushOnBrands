import { useState } from 'react';
import { api } from '../api.js';
import { useSearchParams, Link } from 'react-router-dom';
export default function ResetPassword() {
  const [params] = useSearchParams();
  const [password,setPassword] = useState('');
  const [confirm,setConfirm] = useState('');
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setError(''); setMessage(''); if(password.length<8) return setError('Password must be at least 8 characters.'); if(password!==confirm) return setError('Passwords do not match.'); setBusy(true); try { const r=await api.resetPassword(params.get('token'),password); setMessage(r.message); } catch(x) { setError(x.message); } finally { setBusy(false); } };
  return <section className="about"><h1>Create a new password</h1><p>Choose a new password for your AyushOnBrands account.</p><form className="cf" onSubmit={submit}><label>New password<input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} maxLength={72}/></label><label>Confirm password<input type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required minLength={8} maxLength={72}/></label><button className="btn" disabled={busy}>{busy?'Updating…':'Update password'}</button>{error&&<p className="er">{error}</p>}{message&&<p>{message} <Link to="/">Return to AyushOnBrands</Link></p>}</form></section>;
}
