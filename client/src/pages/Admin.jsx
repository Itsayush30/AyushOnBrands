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

export default function Admin() {
  const [authed, setAuthed] = useState(!!auth.get());
  const [tab, setTab] = useState('articles');
  const [rows, setRows] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | id

  const load = useCallback(async () => {
    if (tab === 'style') return;
    try {
      const fn = { articles: api.admin.articles, users: api.admin.users, comments: api.admin.comments, messages: api.admin.messages, feedback: api.admin.feedback, subscribers: api.admin.subscribers, campaigns: api.admin.campaigns }[tab];
      setRows(await fn());
    } catch { setAuthed(false); }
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
          {['articles', 'users', 'comments', 'messages', 'feedback', 'subscribers', 'campaigns', 'style'].map((t) => <button key={t} className={'chip' + (t === tab ? ' on' : '')} onClick={() => setTab(t)}>{t === 'style' ? 'article style' : t}</button>)}
          <button className="chip" onClick={() => { auth.clear(); setAuthed(false); }}>Log out</button>
        </div>
      </div>
      {tab === 'articles' && <p><button className="btn" onClick={() => setEditing('new')}>+ New article</button></p>}
      {tab === 'style' && <StyleEditor />}
      {tab === 'users' && <div className="cf" style={{ marginBottom: 14, maxWidth: 460 }}>
        <input type="search" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search users by name or email" aria-label="Search users by name or email" />
        <small>{rows.length} registered {rows.length === 1 ? 'user' : 'users'}</small>
      </div>}
      {tab !== 'style' && <div className="tw"><table>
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
