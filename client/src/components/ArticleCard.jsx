import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fmtDate, imgSrc } from '../api.js';

export default function ArticleCard({ a }) {
  const [ready, setReady] = useState(false);

  const author = a.author_name?.trim() || 'Ayush Gupta';

  return (
    <Link
      className="card article-card"
      to={`/post/${a.slug}`}
      reloadDocument
    >
      <img
        className={ready ? '' : 'sk'}
        src={imgSrc(a.image)}
        alt={a.title}
        loading="lazy"
        onLoad={() => setReady(true)}
        onError={() => setReady(true)}
      />

      <div className="cb">

        <div className="article-card-content">

          <span className="tag">
            {a.category}
          </span>

          <h2 title={a.title}>
            {a.title}
          </h2>

          <p>
            {a.excerpt}
          </p>

        </div>

        <div className="meta article-card-meta">

          <span
            className="article-card-author"
            title={author}
          >
            {author}
          </span>

          <span className="article-card-date">
            {fmtDate(a.created_at)}
            {a.read_time && ` · ${a.read_time}`}
          </span>

        </div>

      </div>
    </Link>
  );
}