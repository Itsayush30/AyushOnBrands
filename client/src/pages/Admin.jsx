import { useState, useEffect, useCallback } from 'react';
import { api, auth, fmtDate, imgSrc } from '../api.js';
import { CATS } from '../config.js';

const empty = { title: '', slug: '', category: CATS[0], excerpt: '', image: '', read_time: '5 min read', body: '', published: 1, custom_html: 1, email_notify: 0 };

function Login({ done }) {
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try { const { token } = await api.login(f); auth.set(token); done(); } catch (x) { setErr(x.message); }
  };
  return (
    <section className="about">
      <h1>Admin login</h1>
      <form className="cf" onSubmit={submit}>
        <input type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        <input type="password" placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
        <button className="btn">Sign in</button>
        {err && <small>{err}</small>}
      </form>
    </section>
  );
}

function StyleEditor() {
  const [css, setCss] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => { api.admin.style().then((r) => setCss(r.css || '')).catch(() => {}); }, []);
  const save = async () => { try { await api.admin.saveStyle(css); setMsg('Saved. Applied to every custom-HTML article.'); } catch (x) { setMsg(x.message); } };
  return (
    <div className="cf ed">
      <p>Paste your shared <code>&lt;link&gt;</code> / <code>&lt;style&gt;</code> block once. It is applied to every article that uses "my own HTML design". Your article HTML then only needs the content (h2, p, .def, .two, table, …).</p>
      <textarea rows={24} spellCheck={false} style={{ fontFamily: 'monospace', fontSize: 13 }} value={css} onChange={(e) => setCss(e.target.value)} placeholder="<link …><style>#iub …</style>" />
      <div><button className="btn" onClick={save}>Save style</button></div>
      {msg && <small>{msg}</small>}
    </div>
  );
}

function Editor({ id, back }) {
  const [a, setA] = useState(empty);
  const [err, setErr] = useState('');
  const [up, setUp] = useState(false);
  const pick = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    setErr(''); setUp(true);
    try { const r = await api.admin.uploadImage(f); setA((x) => ({ ...x, image: r.url })); } catch (x) { setErr(x.message); }
    setUp(false);
  };
  useEffect(() => { if (id) api.admin.article(id).then(setA); }, [id]);
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    try { await api.admin.save(id, a); back(); } catch (x) { setErr(x.message); }
  };
  return (
    <form className="cf ed" onSubmit={save}>
      <h2>{id ? 'Edit article' : 'New article'}</h2>
      <input placeholder="Title" value={a.title} onChange={set('title')} required />
      <input placeholder="Slug (auto from title if empty)" value={a.slug} onChange={set('slug')} />
      <select value={a.category} onChange={set('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
      <label>Cover image (upload a file)
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={pick} />
      </label>
      {up && <small>Uploading…</small>}
      {a.image && !up && <div><img src={imgSrc(a.image)} alt="Cover preview" style={{ maxWidth: 260, borderRadius: 10, display: 'block' }} /><button type="button" className="chip" onClick={() => setA({ ...a, image: '' })}>Remove image</button></div>}
      <input placeholder="Read time, e.g. 8 min read" value={a.read_time} onChange={set('read_time')} />
      <textarea rows={3} placeholder="Excerpt" value={a.excerpt} onChange={set('excerpt')} />
      <label><input type="checkbox" checked={!!a.custom_html} onChange={(e) => setA({ ...a, custom_html: e.target.checked ? 1 : 0 })} /> Use my own HTML design (paste a full page or just the markup; shown exactly as written)</label>
      <textarea rows={22} spellCheck={false} style={{ fontFamily: 'monospace', fontSize: 13 }} placeholder={a.custom_html ? 'Paste your full article HTML + CSS here' : 'Body (simple HTML: h2, h3, p, ul, table, .def, .two > .box …)'} value={a.body} onChange={set('body')} />
      <label className="notify-option"><input type="checkbox" checked={!!a.email_notify} onChange={(e) => setA({ ...a, email_notify: e.target.checked ? 1 : 0 })} /> <span><strong>Send email notification to subscribers</strong><small>When this article is published, queue an announcement for opted-in subscribers. Drafts will not send emails.</small></span></label>
      <label><input type="checkbox" checked={!!a.published} onChange={(e) => setA({ ...a, published: e.target.checked ? 1 : 0 })} /> Published</label>
      <div><button className="btn">Save</button> <button type="button" className="chip" onClick={back}>Cancel</button></div>
      {err && <small>{err}</small>}
    </form>
  );
}

function SubmissionEditor({ row, onCancel, onSaved }) {
  const [f, setF] = useState(() => ({
    title: row.title || '', slug: row.profile?.article_slug || '', category: row.category || CATS[0],
    excerpt: row.excerpt || '', read_time: row.profile?.read_time || '5 min read', body: row.body || '',
    profile: { name: row.profile?.name || '', title: row.profile?.title || '', bio: row.profile?.bio || '', linkedin: row.profile?.linkedin || '', upi: row.profile?.upi || '' }
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const change = (key) => (e) => setF((v) => ({ ...v, [key]: e.target.value }));
  const changeProfile = (key) => (e) => setF((v) => ({ ...v, profile: { ...v.profile, [key]: e.target.value } }));
  const save = async (e) => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    try { await api.admin.updateContribution(row.id, f); setNotice('Changes saved successfully.'); await onSaved(); }
    catch (x) { setError(x.message || 'Could not save changes.'); }
    finally { setSaving(false); }
  };
  return <form className="cf ed con-submission-editor" onSubmit={save}>
    <h3>Edit contributor submission #{row.id}</h3>
    <p>You can edit all article text and publication details, plus the author's public text details. Uploaded profile and QR images remain unchanged.</p>
    <label>Article title<input required maxLength={200} value={f.title} onChange={change('title')}/></label>
    <label>Article URL slug (optional)<input maxLength={80} value={f.slug} onChange={change('slug')} placeholder="Generated from the title if empty"/></label>
    <label>Category<select value={f.category} onChange={change('category')}>{CATS.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
    <label>Short description / excerpt<textarea required maxLength={400} rows={3} value={f.excerpt} onChange={change('excerpt')}/></label>
    <label>Reading duration<input maxLength={30} value={f.read_time} onChange={change('read_time')} placeholder="e.g. 6 min read"/></label>
    <label>Article body<textarea required rows={20} spellCheck={false} value={f.body} onChange={change('body')} style={{fontFamily:'monospace'}}/></label>
    <small>HTML markup and normal URLs are supported. Use links such as &lt;a href="https://example.com"&gt;Read more&lt;/a&gt;. Unsafe scripts and unsupported markup are removed when saved.</small>
    <h4>Author details</h4>
    <label>Author name<input required maxLength={80} value={f.profile.name} onChange={changeProfile('name')}/></label>
    <label>Designation<input required maxLength={120} value={f.profile.title} onChange={changeProfile('title')}/></label>
    <label>Author bio<textarea required maxLength={600} rows={4} value={f.profile.bio} onChange={changeProfile('bio')}/></label>
    <label>LinkedIn URL<input maxLength={300} value={f.profile.linkedin} onChange={changeProfile('linkedin')}/></label>
    <label>UPI ID<input maxLength={100} value={f.profile.upi} onChange={changeProfile('upi')}/></label>
    {error&&<p className="con-notice error" role="alert">{error}</p>}{notice&&<p className="con-notice success" role="status">{notice}</p>}
    <div><button className="btn" disabled={saving}>{saving?'Saving…':'Save all changes'}</button> <button type="button" className="chip" onClick={onCancel} disabled={saving}>Close editor</button></div>
  </form>;
}

export default function Admin() {
  const [authed, setAuthed] = useState(!!auth.get());
  const [tab, setTab] = useState('articles');
  const [rows, setRows] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | id
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewNotice, setReviewNotice] = useState({});
  const [submissionEditing, setSubmissionEditing] = useState(null);

  const load = useCallback(async () => {
    if (tab === 'style') return;
    setLoading(true);
    setLoadError('');
    try {
      const fn = { submissions: api.admin.contributions, articles: api.admin.articles, users: api.admin.users, comments: api.admin.comments, messages: api.admin.messages, feedback: api.admin.feedback, subscribers: api.admin.subscribers, campaigns: api.admin.campaigns }[tab];
      if (!fn) throw new Error(`Unknown admin section: ${tab}`);
      const result = await fn();
      // Accept both the current array response and a wrapped { rows: [] } response.
      const list = Array.isArray(result) ? result : (Array.isArray(result?.rows) ? result.rows : []);
      // Normalize optional/legacy author-profile fields so one malformed row cannot crash the whole admin page.
      setRows(list.map((item) => {
        let profile = item?.profile;
        if (!profile && typeof item?.profile_json === 'string') {
          try { profile = JSON.parse(item.profile_json); } catch { profile = {}; }
        }
        return { ...item, profile: profile && typeof profile === 'object' ? profile : {} };
      }));
    } catch (e) {
      // Only an actual authentication failure should return the admin to the login screen.
      if (e.status === 401) setAuthed(false);
      else setLoadError(e.message || 'Could not load this section. Check the server and database logs.');
    } finally { setLoading(false); }
  }, [tab]);
  useEffect(() => { if (authed && editing === null) load(); }, [authed, tab, editing, load]);

  if (!authed) return <Login done={() => setAuthed(true)} />;
  if (editing !== null) return <div className="w adm"><Editor id={editing === 'new' ? null : editing} back={() => setEditing(null)} /></div>;

  const act = (fn) => async () => { await fn(); load(); };
  return (
    <div className="w adm">
      <div className="sec">
        <h1 className="sh">Admin</h1>
        <div>
          {['articles', 'submissions', 'users', 'comments', 'messages', 'feedback', 'subscribers', 'campaigns', 'style'].map((t) => <button key={t} className={'chip' + (t === tab ? ' on' : '')} onClick={() => setTab(t)}>{t === 'submissions' ? 'Article submissions' : t === 'style' ? 'article style' : t}</button>)}
          <button className="chip" onClick={() => { auth.clear(); setAuthed(false); }}>Log out</button>
        </div>
      </div>
      {loadError && <div className="con-notice error" role="alert"><strong>Could not load {tab}.</strong> {loadError} <button className="chip" onClick={load}>Try again</button></div>}
      {tab === 'articles' && <p><button className="btn" onClick={() => setEditing('new')}>+ New article</button></p>}
      {tab === 'style' && <StyleEditor />}
      {tab === 'submissions' && submissionEditing && <SubmissionEditor key={submissionEditing.id} row={submissionEditing} onCancel={() => setSubmissionEditing(null)} onSaved={async () => { await load(); }} />}
      {tab === 'submissions' && <div className="con-admin-heading"><div><h2>Contributor article submissions</h2><p>Review pending articles here. Approving an article publishes it on the website and sends the author an email.</p></div><button className="chip" onClick={load} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh submissions'}</button></div>}
      {tab === 'users' && <div className="cf" style={{ marginBottom: 14, maxWidth: 460 }}>
        <input type="search" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search users by name or email" aria-label="Search users by name or email" />
        <small>{rows.length} registered {rows.length === 1 ? 'user' : 'users'}</small>
      </div>}
      {tab !== 'style' && <div className="tw"><table>
        {tab === 'submissions' && <><thead><tr><th>Article / author</th><th>Status</th><th>Review</th></tr></thead><tbody>
          {rows.map(r=>{const p=r.profile||{};return <tr key={r.id}><td><strong>{r.title||'Untitled submission'}</strong><br/>{p.name||'Author name unavailable'} · {p.title||'—'}<br/>{r.email||'Email unavailable'}</td><td>{r.status||'unknown'}<br/>Mail: {r.mail_status||'—'}</td><td>
            <details><summary>Preview submission</summary><p>{p.bio||'No author bio provided.'}</p>{p.photo&&<img className="con-thumb" src={p.photo} alt="Author"/>}<p>{p.linkedin||''}</p><p>UPI: {p.upi||'—'}</p>{p.qr&&<img className="con-thumb" src={p.qr} alt="QR"/>}<p>{r.category||'—'} · {r.excerpt||''}</p>{r.cover&&<img className="con-thumb" src={r.cover} alt="Cover"/>}<div className="con-admin-body-preview" dangerouslySetInnerHTML={{__html:r.body||''}} /></details>
            {reviewNotice[r.id]&&<p className={`con-notice ${reviewNotice[r.id].type}`} role={reviewNotice[r.id].type==='error'?'alert':'status'}>{reviewNotice[r.id].text}</p>}
            {r.status==='pending'&&<><button className="chip" disabled={reviewingId===r.id} onClick={()=>setSubmissionEditing(r)}>Edit submission</button> <button className="chip" disabled={reviewingId===r.id} onClick={async()=>{if(!confirm('Approve and publish this article?'))return;setReviewingId(r.id);setReviewNotice(x=>({...x,[r.id]:null}));try{const result=await api.admin.review(r.id,'approve');setReviewNotice(x=>({...x,[r.id]:{type:'success',text:result.emailSent===false?'Article published successfully. The author notification email could not be sent; check SMTP settings.':'Article approved and published successfully. The author has been notified by email.'}}));await load();}catch(e){setReviewNotice(x=>({...x,[r.id]:{type:'error',text:`Publishing failed: ${e.message}`}}));}finally{setReviewingId(null);}}}>{reviewingId===r.id?'Publishing…':'Approve & publish'}</button> <button className="chip" disabled={reviewingId===r.id} onClick={async()=>{const feedback=prompt('Reason for rejection (optional)');if(feedback===null)return;setReviewingId(r.id);setReviewNotice(x=>({...x,[r.id]:null}));try{await api.admin.review(r.id,'reject',feedback);setReviewNotice(x=>({...x,[r.id]:{type:'success',text:'Submission rejected successfully.'}}));await load();}catch(e){setReviewNotice(x=>({...x,[r.id]:{type:'error',text:`Rejection failed: ${e.message}`}}));}finally{setReviewingId(null);}}}>Reject</button></>}
            {r.status==='published'&&r.mail_status!=='sent'&&<button className="chip" disabled={reviewingId===r.id} onClick={async()=>{setReviewingId(r.id);try{const v=await api.admin.review(r.id,'resend');setReviewNotice(x=>({...x,[r.id]:{type:v.ok?'success':'error',text:v.ok?'Publication email sent successfully.':'Article is published, but the email could not be sent. Check SMTP settings.'}}));await load();}catch(e){setReviewNotice(x=>({...x,[r.id]:{type:'error',text:e.message}}));}finally{setReviewingId(null);}}}>{reviewingId===r.id?'Sending…':'Retry email'}</button>}
          </td></tr>;})}
          {!loading && rows.length === 0 && <tr><td colSpan="3">No article submissions found yet. Once a contributor successfully submits an article, it will appear here. Click Refresh submissions to check again.</td></tr>}
          {loading && <tr><td colSpan="3">Loading submissions…</td></tr>}
        </tbody></>}
        {tab === 'articles' && <><thead><tr><th>Title</th><th>Category</th><th>Views</th><th>Status</th><th></th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td>{r.title}</td><td>{r.category}</td><td>{r.views}</td><td>{r.published ? 'Live' : 'Draft'}</td>
            <td><button className="chip" onClick={() => setEditing(r.id)}>Edit</button> <button className="chip" onClick={act(() => confirm('Delete?') && api.admin.remove(r.id))}>Delete</button></td></tr>)}
        </tbody></>}
        {tab === 'users' && <><thead><tr>
          <th>User ID</th><th>Name</th><th>Email</th><th>Registered</th><th>Newsletter</th><th>Consent date</th><th>Unsubscribed</th><th>Source</th><th>Comments</th><th>Feedback</th>
        </tr></thead><tbody>
          {rows.filter((r) => `${r.name || ''} ${r.email || ''}`.toLowerCase().includes(userSearch.trim().toLowerCase())).map((r) => <tr key={r.id}>
            <td>{r.id}</td><td>{r.name}</td><td><a href={`mailto:${r.email}`}>{r.email}</a></td><td>{fmtDate(r.created_at)}</td>
            <td>{r.subscription_status === 'subscribed' ? 'Subscribed' : r.subscription_status === 'unsubscribed' ? 'Unsubscribed' : 'Not subscribed'}</td>
            <td>{r.consent_at ? fmtDate(r.consent_at) : '—'}</td><td>{r.unsubscribed_at ? fmtDate(r.unsubscribed_at) : '—'}</td>
            <td>{r.subscription_source || '—'}</td><td>{r.comments_count}</td><td>{r.feedback_count}</td>
          </tr>)}
          {rows.length === 0 && <tr><td colSpan="10">No registered users yet.</td></tr>}
          {rows.length > 0 && rows.filter((r) => `${r.name || ''} ${r.email || ''}`.toLowerCase().includes(userSearch.trim().toLowerCase())).length === 0 && <tr><td colSpan="10">No users match your search.</td></tr>}
        </tbody></>}
        {tab === 'comments' && <><thead><tr><th>Article</th><th>Name</th><th>Comment</th><th>Status</th><th></th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td>{r.article}</td><td>{r.name}</td><td>{r.text}</td><td>{r.approved ? 'Visible' : 'Hidden'}</td>
            <td><button className="chip" onClick={act(() => api.admin.approve(r.id, !r.approved))}>{r.approved ? 'Hide' : 'Show'}</button> <button className="chip" onClick={act(() => api.admin.delComment(r.id))}>Delete</button></td></tr>)}
        </tbody></>}
        {tab === 'messages' && <><thead><tr><th>Date</th><th>From</th><th>Message</th><th></th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td>{fmtDate(r.created_at)}</td><td>{r.name}<br /><a href={`mailto:${r.email}`}>{r.email}</a></td><td>{r.message}</td>
            <td><button className="chip" onClick={act(() => api.admin.delMessage(r.id))}>Delete</button></td></tr>)}
        </tbody></>}
        {tab === 'subscribers' && <><thead><tr><th>Email</th><th>Status</th><th>Consent date</th><th>Source</th></tr></thead><tbody>{rows.map(r => <tr key={r.id}><td>{r.email}</td><td>{r.status}</td><td>{r.consent_at ? fmtDate(r.consent_at) : '—'}</td><td>{r.source}</td></tr>)}</tbody></>}
        {tab === 'campaigns' && <><thead><tr><th>Article</th><th>Status</th><th>Sent</th><th>Created</th><th>Error</th></tr></thead><tbody>{rows.map(r => <tr key={r.id}><td>{r.title}</td><td>{r.status}</td><td>{r.sent_count}</td><td>{fmtDate(r.created_at)}</td><td>{r.last_error || '—'} {r.status === 'failed' && <button className="chip" onClick={act(() => api.admin.retryCampaign(r.article_id))}>Retry</button>}</td></tr>)}</tbody></>}
        {tab === 'feedback' && <><thead><tr><th>Date</th><th>From</th><th>Rating</th><th>Type</th><th>Feedback</th><th></th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td>{fmtDate(r.created_at)}</td><td>{r.name}<br /><a href={`mailto:${r.email}`}>{r.email}</a></td>
            <td title={`${r.rating}/5`} style={{ whiteSpace: 'nowrap' }}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</td><td>{r.category}</td><td>{r.message}</td>
            <td><button className="chip" onClick={act(() => api.admin.delFeedback(r.id))}>Delete</button></td></tr>)}
        </tbody></>}
      </table></div>}
    </div>
  );
}
