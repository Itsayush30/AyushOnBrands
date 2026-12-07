import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fmtDate, imgSrc } from '../api.js';

export default function ArticleCard({ a }) {
  const [ready, setReady] = useState(false); // shimmer until the cover image has loaded
  return (
    <Link className="card" to={`/post/${a.slug}`} reloadDocument>
      <img className={ready ? '' : 'sk'} src={imgSrc(a.image)} alt="" loading="lazy" onLoad={() => setReady(true)} onError={() => setReady(true)} />
      <div className="cb">
        <span className="tag">{a.category}</span>
        <h2>{a.title}</h2>
        <p>{a.excerpt}</p>
        <div className="meta">{fmtDate(a.created_at)} · {a.read_time}</div>
      </div>
    </Link>
  );
}