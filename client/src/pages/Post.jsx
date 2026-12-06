import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SITE } from '../config.js';
import { api, fmtDate, imgSrc } from '../api.js';
import { useFetch } from '../useFetch.js';
import ArticleFrame from '../components/ArticleFrame.jsx';
import Share from '../components/Share.jsx';
import { PostSkeleton, CommentSkeletons } from '../components/Skeleton.jsx';
import { useAuth } from '../auth/AuthContext.jsx';

function Comments({ slug }) {
  const { user, openAuth } = useAuth();
  const [ver, setVer] = useState(0);
  const { data, loading } = useFetch(() => api.comments(slug), [slug, ver]);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setMsg('');
    // Not logged in: ask them to log in first. What they typed stays in the box.
    if (!user) return openAuth('login', 'Please log in first to post a comment. What you typed will be waiting for you.');
    if (!text.trim()) return setMsg('Please write a comment first.');
    try {
      const r = await api.addComment(slug, { text });
      setMsg(r.message); setText('');
      if (r.approved) setVer((v) => v + 1);
    } catch (err) {
      if (err.status === 401) openAuth('login', 'Your session has expired. Please log in again to comment.');
      else setMsg(err.message);
    }
  };
  return (
    <section className="cm">
      <h2>Comments</h2>
      <form onSubmit={submit} noValidate>
        <div className="as">
          {user ? <>Commenting as <b>{user.name}</b></> : (
            <>Log in to join the discussion. <button type="button" className="lk" onClick={() => openAuth('login')}>Log in</button> or <button type="button" className="lk" onClick={() => openAuth('signup')}>sign up</button></>
          )}
        </div>
        <textarea placeholder="Share your thoughts" rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn" type="submit">Post comment</button>
        {msg && <small>{msg}</small>}
      </form>
      {loading ? <CommentSkeletons n={2} /> : !data ? null : data.length ? data.map((c) => (
        <div className="c" key={c.id}><b>{c.name}</b><small>{fmtDate(c.created_at)}</small><p>{c.text}</p></div>
      )) : <p>No comments yet. Be the first to share your thoughts.</p>}
    </section>
  );
}

export default function Post({ openCoffee }) {
  const { slug } = useParams();
  const { data: a, error, loading } = useFetch(() => api.article(slug), [slug]);
  const [coverReady, setCoverReady] = useState(false);
  if (loading) return <PostSkeleton />;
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
      <img className={'cover' + (coverReady ? '' : ' sk')} src={imgSrc(a.image)} alt={a.title} onLoad={() => setCoverReady(true)} onError={() => setCoverReady(true)} />
      <Share title={a.title} />
      {a.custom_html
        ? <ArticleFrame html={a.body} head={a.global_style} />
        : <div className="body" dangerouslySetInnerHTML={{ __html: a.body }} />}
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
