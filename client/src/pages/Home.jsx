import { Link } from 'react-router-dom';
import { SITE } from '../config.js';
import { api } from '../api.js';
import { useFetch } from '../useFetch.js';
import ArticleCard from '../components/ArticleCard.jsx';
import Social from '../components/Social.jsx';
import { CardSkeletons } from '../components/Skeleton.jsx';

export default function Home() {
  const { data, loading } = useFetch(() => api.articles());
  return (
    <div className="w">
      <section className="hero">
        <div className="ht">
          <span className="kick">{SITE.kicker}</span>
          <h1>{SITE.headline}</h1>
          <p>{SITE.sub}</p>
        </div>
        <div className="pc">
          <img className="hp" src={SITE.photo} alt={SITE.authorName} />
          <h3>{SITE.authorName}</h3>
          <span>MBA Marketing · SIBM Nagpur</span>
          <span className="in">Incoming Summer Intern @ ICICI Bank</span>
          <Social />
        </div>
      </section>
      <div className="sec"><h2 className="sh">Latest insights</h2><Link className="back" to="/insights" reloadDocument>View all →</Link></div>
      <div className="grid">
        {loading ? <CardSkeletons n={6} /> : (data || []).slice(0, 6).map((a) => <ArticleCard key={a.id} a={a} />)}
      </div>
    </div>
  );
}