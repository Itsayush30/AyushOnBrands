
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { CATS } from '../config.js';

const initial = {
  title: '',
  category: CATS[0],
  excerpt: '',
  body: '',
  cover: '',
  agree: false
};

const MAX_IMAGE = 2 * 1024 * 1024; // 2 MB per image
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const LINKEDIN = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/\S+$/i;
const UPI = /^[a-z0-9._-]+@[a-z0-9.-]+$/i;
const PAGE = 5;
const NEEDS_INPUT = 'Please add valid input in the highlighted fields.';
const STATUS_NOTE = {
  pending: 'Waiting for editorial review. We will email you when it is published.',
  published: 'Your article is live.',
  rejected: 'Not approved for publication.'
};
const clean = v => String(v || '').replace(/[<>]/g, '').trim();
const fixLink = v => {
  const x = String(v || '').trim();
  return /^(www\.|[a-z]{2,3}\.linkedin|linkedin\.)/i.test(x) ? 'https://' + x : x;
};

const readFile = file => new Promise((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(r.result);
  r.onerror = () => fail(Error('Could not read this file. Please choose it again.'));
  r.readAsDataURL(file);
});

// The 2 MB limit applies to the file the author picks.
async function image(file) {
  if (!TYPES.includes(file.type)) throw Error('Please choose a JPG, PNG or WebP image.');
  if (file.size > MAX_IMAGE) {
    const mb = (Math.ceil(file.size / 1024 / 10.24) / 100).toFixed(2);
    throw Error(`This image is ${mb} MB. The maximum is 2 MB, so please choose a smaller one.`);
  }
  let bmp;
  try { bmp = await createImageBitmap(file); }
  catch { throw Error('This file is not a valid image. Please choose another one.'); }

  const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * scale));
  c.height = Math.max(1, Math.round(bmp.height * scale));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();

  // Keep the same format; if re-encoding makes it too big, send the original.
  const out = c.toDataURL(file.type, 0.9);
  return (out.split(',')[1].length * 3) / 4 <= MAX_IMAGE ? out : readFile(file);
}

const blankProfile = {
  name: '',
  title: '',
  bio: '',
  linkedin: '',
  upi: '',
  photo: '',
  qr: '',
  consent: false
};

export default function Contribute() {
  const { user, openAuth } = useAuth();

  const [f, setF] = useState(initial);

  const [p, setP] = useState(blankProfile);
  const filledFor = useRef(null);

  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');
  const [historyError, setHistoryError] = useState('');
  const [historyLoading, setHistoryLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [stage, setStage] = useState('');
  const [preview, setPreview] = useState(false);
  const [errors, setErrors] = useState({});
  const [filter, setFilter] = useState('all');
  const [shown, setShown] = useState(PAGE);

  const load = async () => {
    setHistoryLoading(true);
    setHistoryError('');

    try {
      const r = await api.contrib.list();

      setRows(Array.isArray(r.rows) ? r.rows : []);
      // Fill the saved author profile once per account, so Refresh never
      // overwrites what the author is typing.
      const previous = filledFor.current;
      if (previous !== user.id) {
        filledFor.current = user.id;
        setP(x => ({
          ...(previous ? blankProfile : x),
          ...(r.profile || {})
        }));
      }
    } catch (e) {
      setHistoryError(e.message || 'Could not load submission history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (user) load();
  }, [user?.id]);

  const clearError = key => setErrors(x => {
    if (!x[key]) return x;
    const { [key]: _, ...rest } = x;
    return rest;
  });

  const field = key => e => {
    setF({ ...f, [key]: e.target.value });
    clearError(key);
  };

  const pf = key => e => {
    setP({ ...p, [key]: e.target.value });
    clearError(key);
  };

  const upload = (key, profile = false) => async e => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setStage('Preparing your image');
    clearError(key);

    try {
      const data = await image(file);

      (profile ? setP : setF)(x => ({
        ...x,
        [key]: data
      }));

    } catch (x) {
      // The rejected file is not kept; any earlier valid image stays.
      setErrors(all => ({ ...all, [key]: x.message }));
    } finally {
      setUploading(false);
      setStage('');
      e.target.value = '';
    }
  };

  const validate = () => {
    const x = {};
    const link = fixLink(p.linkedin);
    if (!clean(p.name)) x.name = 'Please add your author display name.';
    if (!p.photo) x.photo = 'Please add a profile image (max 2 MB).';
    if (!clean(p.title)) x.designation = 'Please add your designation.';
    if (!clean(p.bio)) x.bio = 'Please add your author bio.';
    if (link && !LINKEDIN.test(link)) x.linkedin = 'Please add a valid LinkedIn URL, e.g. https://www.linkedin.com/in/your-name';
    if (p.upi.trim() && !UPI.test(p.upi.trim())) x.upi = 'Please add a valid UPI ID, e.g. name@bank';
    if ((p.upi.trim() || p.qr) && !p.consent) x.consent = 'Please give consent to show payment details, or remove them.';
    if (!clean(f.title)) x.title = 'Please add an article title.';
    if (!clean(f.excerpt)) x.excerpt = 'Please add a short description.';
    if (!f.cover) x.cover = 'Please add a cover image (max 2 MB).';
    if (!f.body.replace(/<[^>]*>/g, '').trim()) x.body = 'Please write your article body.';
    if (!f.agree) x.agree = 'Please confirm this is your original work.';
    return x;
  };

  const submit = async e => {
    e.preventDefault();
    if (busy || uploading) return;

    const found = validate();
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      setMsgType('error');
      setMsg(NEEDS_INPUT);
      const el = document.querySelector(`[data-field="${first}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.querySelector('input,textarea')?.focus({ preventScroll: true });
      return;
    }

    setBusy(true);
    setStage('Submitting your article securely');
    setMsg('');

    try {
      const result = await api.contrib.submit({
        ...f,
        profile: { ...p, linkedin: fixLink(p.linkedin), upi: p.upi.trim() }
      });

      setF(initial);
      setPreview(false);
      setFilter('all');
      setMsgType('success');

      setMsg(
        `Your article was submitted successfully (submission #${result.id}). It is now awaiting editorial review. We will email you when it is published.`
      );

      setBusy(false);
      setStage('');

      // Refresh submission history in the background.
      load();
    } catch (x) {
      setMsgType('error');
      setMsg(
        x.message || 'Your article could not be submitted. Please try again.'
      );

      setBusy(false);
      setStage('');
    }
  };

  const error = key => errors[key] && (
    <small className="con-error" role="alert">{errors[key]}</small>
  );
  const box = key => `con-group${errors[key] ? ' con-invalid' : ''}`;
  const count = (value, max) => (
    <small className="con-count">{value.length} / {max} characters</small>
  );

  const file = (label, key, profile = false) => {
    const value = (profile ? p : f)[key];
    return (
      <div className={box(key)} data-field={key}>
        <label className="con-field">
          {label}
          <input type="file" accept={TYPES.join(',')} onChange={upload(key, profile)} />
          <small>JPG, PNG or WebP, maximum 2 MB.</small>
        </label>
        {error(key)}
        {value && (
          <>
            <img className="con-thumb" src={value} alt="Selected image" />
            <button
              type="button"
              className="chip"
              onClick={() => {
                (profile ? setP : setF)(x => ({ ...x, [key]: '' }));
                clearError(key);
              }}
            >
              Remove image
            </button>
          </>
        )}
      </div>
    );
  };

  const counts = rows.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {});
  const visible = filter === 'all' ? rows : rows.filter(r => r.status === filter);

  return (
    <section className="w con con-page">

      <div className="con-heading">
        <h1>Write for Us</h1>

        <p>
          Share your original business, branding and marketing insights
          with our readers. Become a part of the AyushOnBrands community.
        </p>
      </div>

      {!user ? (
        <div className="con-auth-card">

          <h2>Join Our Contributor Community</h2>

          <p>
            Have an idea worth sharing? Join AyushOnBrands and contribute
            your knowledge, perspectives and original articles.
          </p>

          <div className="con-auth-actions">

            <button
              type="button"
              className="btn con-auth-button"
              onClick={() =>
                openAuth('login', 'Log in to submit an article.')
              }
            >
              Log In
            </button>

            <button
              type="button"
              className="btn con-auth-button"
              onClick={() => openAuth('signup')}
            >
              Create Account
            </button>

          </div>

          <p className="con-auth-note">
            Already have an account? Log in. New to AyushOnBrands?
            Create an account to get started.
          </p>

        </div>
      ) : (
        <>

          <form className="cf ed" onSubmit={submit} noValidate>

            <div className="con-form-section">

              <h2>Author Profile</h2>

              <p>
                Your name, photo, designation and bio appear on your
                published article.
              </p>

              <div className={box('name')} data-field="name">
              <label className="con-field">
                Author display name

                <input
                  required
                  maxLength={80}
                  value={p.name}
                  onChange={pf('name')}
                />
              </label>
              {error('name')}
              </div>

              <label className="con-field">
                Registered email ID (private)

                <input
                  value={user.email}
                  readOnly
                  type="email"
                />

                <small>
                  Publication notifications will be sent to this email.
                  It is not displayed publicly.
                </small>
              </label>

              {file('Profile image *', 'photo', true)}

              <div className={box('designation')} data-field="designation">
              <label className="con-field">
                Designation

                <input
                  required
                  maxLength={120}
                  placeholder="e.g. MBA Student | Marketing"
                  value={p.title}
                  onChange={pf('title')}
                />
              </label>
              {error('designation')}
              </div>

              <div className={box('bio')} data-field="bio">
              <label className="con-field">
                Author bio

                <textarea
                  required
                  maxLength={600}
                  rows={4}
                  value={p.bio}
                  onChange={pf('bio')}
                />
              </label>
              {count(p.bio, 600)}
                {error('bio')}
              </div>

              <div className={box('linkedin')} data-field="linkedin">
              <label className="con-field">
                LinkedIn URL (optional)

                <input
                  type="url"
                  value={p.linkedin}
                  maxLength={300}
                  onChange={pf('linkedin')}
                  placeholder="https://www.linkedin.com/in/..."
                />
              </label>
              {error('linkedin')}
              </div>

            </div>

            <div className="con-form-section">

              <h2>Optional Author Support</h2>

              <p>
                Readers can voluntarily support your work through
                the payment details you choose to share.
              </p>

              <div className={box('upi')} data-field="upi">
              <label className="con-field">
                UPI ID

                <input
                  value={p.upi}
                  onChange={pf('upi')}
                  placeholder="name@bank"
                  maxLength={100}
                />
              </label>
              {error('upi')}
              </div>

              {file('UPI QR image (optional)', 'qr', true)}

              {(p.upi || p.qr) && (
                <div className={box('consent')} data-field="consent">
                <label className="con-checkbox">
                  <input
                    type="checkbox"
                    required
                    checked={p.consent}
                    onChange={e => {
                      setP({ ...p, consent: e.target.checked });
                      clearError('consent');
                    }}
                  />

                  <span>
                    I consent to displaying these payment details publicly
                    on my article. Contributions are voluntary.
                  </span>
                </label>
                {error('consent')}
                </div>
              )}

            </div>

            <div className="con-form-section">

              <h2>Article Details</h2>

              <div className={box('title')} data-field="title">
              <label className="con-field">
                Title

                <input
                  required
                  maxLength={200}
                  value={f.title}
                  onChange={field('title')}
                />
              </label>
              {count(f.title, 200)}
                {error('title')}
              </div>

              <label className="con-field">
                Category

                <select
                  value={f.category}
                  onChange={field('category')}
                >
                  {CATS.map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>

              <div className={box('excerpt')} data-field="excerpt">
              <label className="con-field">
                Short description

                <textarea
                  required
                  maxLength={400}
                  rows={3}
                  value={f.excerpt}
                  onChange={field('excerpt')}
                />
              </label>
              {count(f.excerpt, 400)}
                {error('excerpt')}
              </div>

              {file('Cover image *', 'cover')}

              <div className={box('body')} data-field="body">
              <label className="con-field">
                Article body

                <textarea
                  required
                  rows={15}
                  value={f.body}
                  onChange={field('body')}
                  placeholder={'Write your article here. HTML tags are supported. You may also paste a normal URL. Example: <a href="https://example.com">link text</a>'}
                />
              </label>
              {error('body')}
              </div>

              <small>
                HTML formatting and clickable links are supported.
                Add a normal HTTPS URL or use an HTML anchor such as
                &lt;a href="https://example.com"&gt;Read more&lt;/a&gt;.
                Custom scripts and styling are not accepted.
              </small>

              <div className={box('agree')} data-field="agree">
              <label className="con-checkbox">
                <input
                  type="checkbox"
                  required
                  checked={f.agree}
                  onChange={e => {
                    setF({ ...f, agree: e.target.checked });
                    clearError('agree');
                  }}
                />

                <span>
                  I confirm this is my original work and agree to
                  editorial review and publication if approved.
                </span>
              </label>
              {error('agree')}
              </div>

            </div>

            {msg && !(msg === NEEDS_INPUT && !Object.keys(errors).length) && (
              <div
                className={`con-notice ${msgType}`}
                role={msgType === 'error' ? 'alert' : 'status'}
              >
                {msg}
                {msgType === 'error' && Object.keys(errors).length > 0 && (
                  <ul>
                    {Object.entries(errors).map(([k, v]) => <li key={k}>{v}</li>)}
                  </ul>
                )}
              </div>
            )}

            <div className="con-actions">

              <button
                type="button"
                className="chip"
                onClick={() => setPreview(!preview)}
              >
                {preview ? 'Hide Preview' : 'Preview Article'}
              </button>

              <button
                className="btn"
                disabled={busy || uploading}
              >
                {busy
                  ? 'Submitting…'
                  : uploading
                    ? 'Preparing image…'
                    : 'Submit for Review'}
              </button>

            </div>

            {(busy || uploading) && (
              <div
                className="con-progress"
                role="status"
                aria-live="polite"
              >

                <div className="con-progress-top">
                  <span
                    className="con-spinner"
                    aria-hidden="true"
                  />

                  <span>{stage || 'Please wait'}</span>
                </div>

                <div className="con-progress-track">
                  <span />
                </div>

                <small>
                  Your article and images are being securely processed.
                  Please keep this page open.
                </small>

              </div>
            )}

            {preview && (
              <div className="con-preview">

                <h2>{f.title || 'Article title'}</h2>

                <p>
                  {p.name} {p.title && `· ${p.title}`}
                </p>

                <p>{f.excerpt}</p>

                {f.cover && (
                  <img src={f.cover} alt="Cover" />
                )}

                <pre>{f.body}</pre>

              </div>
            )}

          </form>

          <div className="con-history">

            <div className="con-history-head">
              <h2>My Submissions</h2>
              <button type="button" className="chip" onClick={load} disabled={historyLoading}>
                {historyLoading ? 'Refreshing…' : 'Refresh'}
              </button>
            </div>

            {historyError && (
              <div className="con-notice error" role="alert">
                Submission history could not be loaded: {historyError}
                <button type="button" className="chip" onClick={load}>Retry</button>
              </div>
            )}

            {rows.length > 0 && (
              <div className="con-filters">
                {['all', 'pending', 'published', 'rejected'].map(k => (
                  <button
                    type="button"
                    key={k}
                    className={`chip${filter === k ? ' on' : ''}`}
                    aria-pressed={filter === k}
                    onClick={() => { setFilter(k); setShown(PAGE); }}
                  >
                    {k[0].toUpperCase() + k.slice(1)} ({k === 'all' ? rows.length : counts[k] || 0})
                  </button>
                ))}
              </div>
            )}

            {visible.slice(0, shown).map(r => (
              <article className="con-item" key={r.id}>
                <div className="con-item-head">
                  <strong>{r.title}</strong>
                  <span className={`con-status ${r.status}`}>{r.status}</span>
                </div>
                <small>
                  #{r.id}
                  {r.category && ` · ${r.category}`}
                  {r.created_at && ` · Submitted ${fmtDate(r.created_at)}`}
                </small>
                <p>{STATUS_NOTE[r.status]}</p>
                {r.feedback && <p className="con-feedback">Editorial feedback: {r.feedback}</p>}
                {r.published_slug && <Link to={'/post/' + r.published_slug}>Read article →</Link>}
              </article>
            ))}

            {visible.length > shown && (
              <button type="button" className="chip" onClick={() => setShown(shown + PAGE)}>
                Show more ({visible.length - shown})
              </button>
            )}

            {historyLoading && !rows.length && <p>Loading your submissions…</p>}

            {!historyLoading && !historyError && !visible.length && (
              <p>
                {rows.length
                  ? `No ${filter} submissions.`
                  : 'No submissions yet. Articles you submit will appear here.'}
              </p>
            )}

          </div>

        </>
      )}

    </section>
  );
}
