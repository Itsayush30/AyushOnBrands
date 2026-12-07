import { SITE } from '../config.js';

export default function Footer({ openCoffee, openFeedback }) {
  return (
    <footer className="ft">
      <b>{SITE.name}</b><br />
      <span>Exploring business, markets, management, finance, technology and ideas that shape the corporate world.</span>
      {/* CHANGED: links are in two groups. On a phone each group gets its own row, so "Buy me a coffee" always sits next to "Feedback" */}
      <div className="fl">
        <div className="fls">
          <a href={SITE.li} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href={SITE.ig} target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href={`mailto:${SITE.mail}`}>Email</a>
        </div>
        <div className="fls">
          <a href="#" onClick={(e) => { e.preventDefault(); openFeedback(); }}>Feedback</a>
          <a href="#" onClick={(e) => { e.preventDefault(); openCoffee(); }}>Buy me a coffee</a>
        </div>
      </div>
      <div className="mw">Made with <span>♥</span> by Ayush</div>
      <span>© {new Date().getFullYear()}</span>
    </footer>
  );
}