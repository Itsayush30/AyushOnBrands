import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SITE, CATS } from '../config.js';
import { api } from '../api.js';
import { useFetch } from '../useFetch.js';
import ArticleCard from '../components/ArticleCard.jsx';
import { CardSkeletons } from '../components/Skeleton.jsx';

export default function Insights() {
  const [params, setParams] = useSearchParams();
  const cat = params.get('category') || 'All';
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  useEffect(() => { const t = setTimeout(() => setDq(q), 250); return () => clearTimeout(t); }, [q]);
  const { data, loading } = useFetch(() => api.articles({ category: cat, q: dq }), [cat, dq]);

  return (
    <div className="w">
      <section className="hero"><div className="ht"><span className="kick">{SITE.kicker}</span><h1>Insights</h1><p>{SITE.desc}</p></div></section>
      <div className="bar">
        <input type="search" placeholder="Search insights" aria-label="Search insights" value={q} onChange={(e) => setQ(e.target.value)} />
        {['All', ...CATS].map((c) => (
          <button key={c} className={'chip' + (c === cat ? ' on' : '')}
            onClick={() => setParams(c === 'All' ? {} : { category: c })}>{c}</button>
        ))}
      </div>
      <div className="grid">
        {loading ? <CardSkeletons n={6} /> : (data || []).length ? data.map((a) => <ArticleCard key={a.id} a={a} />)
          : <p>No articles found. New insights are on the way.</p>}
      </div>
    </div>
  );
}
