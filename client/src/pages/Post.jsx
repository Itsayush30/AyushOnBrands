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
  const [upiMessage, setUpiMessage] = useState('');
  if (loading) return <PostSkeleton />;
  if (error) return <div className="art"><Link className="back" to="/">← All articles</Link><h1>Article not found</h1></div>;
  const author = a.author || { name: SITE.authorName, title: SITE.role, bio: SITE.authorBio, photo: SITE.photo, linkedin: SITE.li };
  document.title = `${a.title} | ${SITE.name}`;
  return (
    <article className="art">
      <Link className="back" to="/">← All articles</Link>
      <h1>{a.title}</h1>
      <span className="tag">{a.category}</span>
      <div className="by">
        <img src={imgSrc(author.photo)} alt="" />
        <div><strong>{author.name}</strong><div className="meta">{fmtDate(a.created_at)} · {a.read_time} · {a.views} views</div></div>
      </div>
      <img className={'cover' + (coverReady ? '' : ' sk')} src={imgSrc(a.image)} alt={a.title} onLoad={() => setCoverReady(true)} onError={() => setCoverReady(true)} />
      <Share title={a.title} />
      {a.custom_html
        ? <ArticleFrame html={a.body} head={a.global_style} />
        : <div className="body" dangerouslySetInnerHTML={{ __html: a.body }} />}
      <Share title={a.title} />
      {!a.author && <div className="sup">
        <h3>Enjoyed this article?</h3>
        <p>If it helped you learn something new, you can support more insights like this.</p>
        <button className="bmc" onClick={openCoffee}>☕ Buy me a coffee</button>
      </div>}
      <div className="au">
        <img src={imgSrc(author.photo)} alt="" />
        <div><h3>Written by {author.name}</h3><div className="meta">{author.title}</div><p>{author.bio}</p>{author.linkedin && <a className="author-linkedin" href={author.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`View ${author.name}'s LinkedIn profile`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.44-2.13 2.94v5.67H9.35V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.26 2.37 4.26 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/></svg><span>Connect on LinkedIn</span></a>}</div>
      </div>
      {a.author && (author.upi || author.qr) && <section className="sup author-support" aria-labelledby="author-support-title"><h3 id="author-support-title">Support {author.name}'s work</h3><p>If you found this article valuable, you may support the author with a voluntary contribution. This is completely optional.</p>{author.qr && <div className="author-qr"><img src={imgSrc(author.qr)} alt={`UPI payment QR code for ${author.name}`} /><a className="chip" href={imgSrc(author.qr)} download={`upi-qr-${(author.name||'author').trim().replace(/[^a-z0-9]+/gi,'-').toLowerCase()}.png`}>Save QR image</a></div>}{author.upi && <div className="author-upi"><span><strong>UPI ID</strong><code>{author.upi}</code></span><button type="button" className="chip" onClick={async()=>{try{await navigator.clipboard.writeText(author.upi);setUpiMessage('UPI ID copied.');}catch{setUpiMessage('Could not copy automatically. Please select and copy the UPI ID.');}}}>Copy UPI ID</button></div>}{upiMessage && <p className="upi-feedback" role="status" aria-live="polite">{upiMessage}</p>}</section>}
      <Comments slug={slug} />
    </article>
  );
}
