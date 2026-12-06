import { SITE } from '../config.js';

export default function Footer({ openCoffee, openFeedback }) {
  return (
    <footer className="ft">
      <b>{SITE.name}</b><br />
      Exploring business, markets, management, finance, technology and ideas that shape the corporate world.
      <div className="fl">
        <a href={SITE.li} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href={SITE.ig} target="_blank" rel="noopener noreferrer">Instagram</a>
        <a href={`mailto:${SITE.mail}`}>Email</a>
        <a href="#" onClick={(e) => { e.preventDefault(); openFeedback(); }}>Feedback</a>
        <a href="#" onClick={(e) => { e.preventDefault(); openCoffee(); }}>Buy me a coffee</a>
      </div>
      <div className="mw">Made with <span>♥</span> by Ayush</div>
      © {new Date().getFullYear()}
    </footer>
  );
}
