import { Link } from 'react-router-dom';
import { fmtDate } from '../api.js';

export default function ArticleCard({ a }) {
  return (
    <Link className="card" to={`/post/${a.slug}`}>
      <img src={a.image} alt="" loading="lazy" />
      <div className="cb">
        <span className="tag">{a.category}</span>
        <h2>{a.title}</h2>
        <p>{a.excerpt}</p>
        <div className="meta">{fmtDate(a.created_at)} · {a.read_time}</div>
      </div>
    </Link>
  );
}
