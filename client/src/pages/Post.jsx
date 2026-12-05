import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SITE } from '../config.js';
import { api, fmtDate } from '../api.js';
import { useFetch } from '../useFetch.js';
import Share from '../components/Share.jsx';

function Comments({ slug }) {
  const { data, loading } = useFetch(() => api.comments(slug), [slug]);
  const [form, setForm] = useState({ name: '', text: '' });
  const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try { const r = await api.addComment(slug, form); setMsg(r.message); setForm({ name: '', text: '' }); }
    catch (err) { setMsg(err.message); }
  };
  return (
    <section className="cm">
      <h2>Comments</h2>
      <form onSubmit={submit}>
        <input placeholder="Your name" value={form.name} maxLength={60} required onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <textarea placeholder="Share your thoughts" rows={4} maxLength={1000} required value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
        <button className="btn" type="submit">Post comment</button>
        {msg && <small>{msg}</small>}
      </form>
      {loading ? null : data.length ? data.map((c) => (
        <div className="c" key={c.id}><b>{c.name}</b><small>{fmtDate(c.created_at)}</small><p>{c.text}</p></div>
      )) : <p>No comments yet. Be the first to share your thoughts.</p>}
    </section>
  );
}

export default function Post({ openCoffee }) {
  const { slug } = useParams();
  const { data: a, error, loading } = useFetch(() => api.article(slug), [slug]);
  if (loading) return <div className="art"><p>Loading…</p></div>;
  if (error) return <div className="art"><Link className="back" to="/">← All articles</Link><h1>Article not found</h1></div>;
  document.title = `${a.title} | ${SITE.name}`;
  return (
    <article className="art">
      <Link className="back" to="/">← All articles</Link>
      <h1>{a.title}</h1>
      <span className="tag">{a.category}</span>
      <div className="by">
        <img src={SITE.photo} alt="" />
        <div><strong>{SITE.authorName}</strong><div className="meta">{fmtDate(a.created_at)} · {a.read_time} · {a.views} views</div></div>
      </div>
      <img className="cover" src={a.image} alt={a.title} />
      <Share title={a.title} />
      <div className="body" dangerouslySetInnerHTML={{ __html: a.body }} />
      <Share title={a.title} />
      <div className="sup">
        <h3>Enjoyed this article?</h3>
        <p>If it helped you learn something new, you can support more insights like this.</p>
        <button className="bmc" onClick={openCoffee}>☕ Buy me a coffee</button>
      </div>
      <div className="au">
        <img src={SITE.photo} alt="" />
        <div><h3>Written by {SITE.authorName}</h3><div className="meta">{SITE.role}</div><p>{SITE.authorBio}</p></div>
      </div>
      <Comments slug={slug} />
    </article>
  );
}
