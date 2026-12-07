import { Link } from 'react-router-dom';
import { SITE } from '../config.js';
import Social from '../components/Social.jsx';

export default function About({ openCoffee }) {
  const P = SITE.aboutParas;
  return (
    <section className="about">
      <img src={SITE.photo} alt={SITE.authorName} />
      <h1>Hi, I’m {SITE.authorName}</h1>
      <div className="badges"><span>{SITE.role}</span><span>{SITE.edu}</span></div>
      <Social />
      <div className="tx">{P.map((t, i) => <p key={i} className={i === P.length - 1 ? 'qt' : ''}>{t}</p>)}</div>
      <h2 className="sh" style={{ margin: '36px 0 16px' }}>Experience</h2>
      <div className="xp">{SITE.exp.map((x) => <div key={x.t}><b>{x.t}</b><span>{x.s}</span></div>)}</div>
      <h2 className="sh" style={{ margin: '36px 0 16px' }}>Education</h2>
      <div className="tl">{SITE.timeline.map((x) => <div className="ti" key={x.t}><span className="yr">{x.y}</span><b>{x.t}</b><span>{x.s}</span></div>)}</div>
      <figure className="fg">
        <img src={SITE.stage} alt="Ayush Gupta on stage with Dr. Upinder Dhar at SIBM Nagpur" loading="lazy" />
        <h3>Sharing the stage with Dr. Upinder Dhar</h3>
        <p>Case Method session at SIBM Nagpur with Dr. Upinder Dhar, Chairman &amp; Distinguished Professor, People Development Foundation India, Indore</p>
      </figure>
      {/* CHANGED: the coffee box now has a heading and a short message (same style as the article pages), not just a button */}
      <div className="sup">
        <h3>Like what you read here?</h3>
        <p>I write these insights alongside my MBA. If they’ve helped you learn something new, a coffee helps me keep the ideas coming.</p>
        <button className="bmc" onClick={openCoffee}>☕ Buy me a coffee</button>
      </div>
      <p style={{ marginTop: 28 }}><Link className="back" to="/insights">Read my insights →</Link></p>
    </section>
  );
}