import { useState, useEffect, useCallback } from 'react';
import { api, auth, fmtDate } from '../api.js';
import { CATS } from '../config.js';

const empty = { title: '', slug: '', category: CATS[0], excerpt: '', image: '', read_time: '5 min read', body: '', published: 1 };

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

function Editor({ id, back }) {
  const [a, setA] = useState(empty);
  const [err, setErr] = useState('');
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
      <input placeholder="Cover image URL" value={a.image} onChange={set('image')} />
      <input placeholder="Read time, e.g. 8 min read" value={a.read_time} onChange={set('read_time')} />
      <textarea rows={3} placeholder="Excerpt" value={a.excerpt} onChange={set('excerpt')} />
      <textarea rows={18} placeholder="Body (HTML: h2, h3, p, ul, table, .def, .two > .box, .st, .eq, .res, .end …)" value={a.body} onChange={set('body')} />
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
  const [editing, setEditing] = useState(null); // null | 'new' | id

  const load = useCallback(async () => {
    try {
      const fn = { articles: api.admin.articles, comments: api.admin.comments, messages: api.admin.messages, feedback: api.admin.feedback }[tab];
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
          {['articles', 'comments', 'messages', 'feedback'].map((t) => <button key={t} className={'chip' + (t === tab ? ' on' : '')} onClick={() => setTab(t)}>{t}</button>)}
          <button className="chip" onClick={() => { auth.clear(); setAuthed(false); }}>Log out</button>
        </div>
      </div>
      {tab === 'articles' && <p><button className="btn" onClick={() => setEditing('new')}>+ New article</button></p>}
      <div className="tw"><table>
        {tab === 'articles' && <><thead><tr><th>Title</th><th>Category</th><th>Views</th><th>Status</th><th></th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td>{r.title}</td><td>{r.category}</td><td>{r.views}</td><td>{r.published ? 'Live' : 'Draft'}</td>
            <td><button className="chip" onClick={() => setEditing(r.id)}>Edit</button> <button className="chip" onClick={act(() => confirm('Delete?') && api.admin.remove(r.id))}>Delete</button></td></tr>)}
        </tbody></>}
        {tab === 'comments' && <><thead><tr><th>Article</th><th>Name</th><th>Comment</th><th>Status</th><th></th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td>{r.article}</td><td>{r.name}</td><td>{r.text}</td><td>{r.approved ? 'Visible' : 'Hidden'}</td>
            <td><button className="chip" onClick={act(() => api.admin.approve(r.id, !r.approved))}>{r.approved ? 'Hide' : 'Show'}</button> <button className="chip" onClick={act(() => api.admin.delComment(r.id))}>Delete</button></td></tr>)}
        </tbody></>}
        {tab === 'messages' && <><thead><tr><th>Date</th><th>From</th><th>Message</th><th></th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td>{fmtDate(r.created_at)}</td><td>{r.name}<br /><a href={`mailto:${r.email}`}>{r.email}</a></td><td>{r.message}</td>
            <td><button className="chip" onClick={act(() => api.admin.delMessage(r.id))}>Delete</button></td></tr>)}
        </tbody></>}
        {tab === 'feedback' && <><thead><tr><th>Date</th><th>From</th><th>Rating</th><th>Type</th><th>Feedback</th><th></th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td>{fmtDate(r.created_at)}</td><td>{r.name}<br /><a href={`mailto:${r.email}`}>{r.email}</a></td>
            <td title={`${r.rating}/5`} style={{ whiteSpace: 'nowrap' }}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</td><td>{r.category}</td><td>{r.message}</td>
            <td><button className="chip" onClick={act(() => api.admin.delFeedback(r.id))}>Delete</button></td></tr>)}
        </tbody></>}
      </table></div>
    </div>
  );
}
