import { Link } from 'react-router-dom';
import { SITE } from '../config.js';
import { api } from '../api.js';
import { useFetch } from '../useFetch.js';

export default function Categories() {
  const { data } = useFetch(() => api.categories());
  return (
    <div className="w">
      <section className="hero"><div className="ht"><span className="kick">{SITE.kicker}</span><h1>Categories</h1><p>Browse the ideas shaping the corporate world by topic.</p></div></section>
      <div className="cats">
        {(data || []).map((c) => (
          <Link key={c.name} className="cat" to={`/insights?category=${encodeURIComponent(c.name)}`}>
            <b>{c.name}</b><span>{c.count} {c.count === 1 ? 'article' : 'articles'}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
