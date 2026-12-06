import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { FEEDBACK_CATS } from '../config.js';
import { useAuth } from '../auth/AuthContext.jsx';

const WORDS = ['Poor', 'Could be better', 'Good', 'Great', 'Excellent'];

export default function FeedbackModal({ close }) {
  const { user, openAuth } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [category, setCategory] = useState('');
  const [message, setMessage] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [close]);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!rating) return setErr('Please choose a star rating.');
    if (!category) return setErr('Please choose a feedback type.');
    if (message.trim().length < 3) return setErr('Please write a few words of feedback.');
    setBusy(true);
    try {
      await api.feedback({ rating, category, message });
      setSent(true);
    } catch (ex) {
      if (ex.status === 401) { close(); openAuth('login', 'Your session has expired. Please log in again to send feedback.'); return; }
      setErr(ex.message);
      setBusy(false);
    }
  };

  const shown = hover || rating;
  return (
    <div className="md" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="mb am fm" role="dialog" aria-modal="true" aria-label="Send feedback">
        <button className="mx" onClick={close} aria-label="Close">×</button>
        {sent ? (
          <div className="fdone">
            <div className="tick" aria-hidden="true">✓</div>
            <h3>Thank you!</h3>
            <p>Your feedback means a lot and helps make this site better.</p>
            <button className="btn" type="button" onClick={close}>Close</button>
          </div>
        ) : (
          <>
            <h3>Share your feedback</h3>
            <p className="fsub">Sending as <b>{user?.name}</b></p>
            <form onSubmit={submit} noValidate>
              <div>
                <span className="fl2">How was your experience?</span>
                <div className="stars" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
                      className={n <= shown ? 'on' : ''} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}>★</button>
                  ))}
                  <em className="rw">{shown ? WORDS[shown - 1] : ''}</em>
                </div>
              </div>
              <div>
                <span className="fl2">What is it about?</span>
                <div className="fc">
                  {FEEDBACK_CATS.map((c) => (
                    <button key={c} type="button" className={'chip' + (c === category ? ' on' : '')} onClick={() => setCategory(c)}>{c}</button>
                  ))}
                </div>
              </div>
              <label>Your feedback
                <textarea rows={4} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="What did you like? What could be better?" />
              </label>
              {err && <p className="er" role="alert">{err}</p>}
              <button className="btn" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send feedback'}</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
