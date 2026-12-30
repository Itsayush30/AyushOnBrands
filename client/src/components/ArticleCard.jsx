import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { fmtDate, imgSrc } from '../api.js';
import ExpandedCard from './ExpandedCard.jsx';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function ArticleCard({ a }) {
  const [ready, setReady] = useState(false);
  const [from, setFrom] = useState(null); // card position while expanded
  const [cut, setCut] = useState(null);   // null = whole excerpt fits
  const cardRef = useRef(null);
  const descRef = useRef(null);
  const author = a.author_name?.trim() || 'Ayush Gupta';
  const text = a.excerpt || '';

  // Find the longest run of whole words that fits together with "Read more".
  useLayoutEffect(() => {
    const box = descRef.current;
    if (!box) return undefined;
    let live = true;

    const fit = () => {
      if (!live) return;
      const probe = document.createElement('p');
      probe.className = 'fx-desc fx-probe';
      box.appendChild(probe);
      const lh = parseFloat(getComputedStyle(probe).lineHeight);
      const max = Math.max(1, Math.floor((box.clientHeight + 1) / lh)) * lh + 1;
      const fits = (str, more) => {
        probe.textContent = more ? `${str}...` : str;
        if (more) {
          const s = document.createElement('span');
          s.className = 'fx-more';
          s.textContent = 'Read more';
          probe.append(' ', s);
        }
        return probe.offsetHeight <= max;
      };

      if (fits(text, false)) setCut(null);
      else {
        const words = text.split(/\s+/);
        let lo = 0;
        let hi = words.length;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          if (fits(words.slice(0, mid).join(' '), true)) lo = mid;
          else hi = mid - 1;
        }
        setCut(words.slice(0, lo).join(' ').replace(/[\s.,;:!?-]+$/, ''));
      }
      probe.remove();
    };

    fit();
    document.fonts?.ready.then(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => { live = false; observer.disconnect(); };
  }, [text]);

  // 3D tilt + spotlight that follows the mouse.
  const move = (e) => {
    if (e.pointerType !== 'mouse' || calm()) return;
    const el = cardRef.current;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
    el.style.setProperty('--rx', `${(0.5 - y) * 8}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * 10}deg`);
  };
  const leave = () => {
    cardRef.current.style.setProperty('--rx', '0deg');
    cardRef.current.style.setProperty('--ry', '0deg');
  };

  return (
    <>
      <article
        ref={cardRef}
        className={'card article-card fx' + (from ? ' fx-away' : '')}
        onPointerMove={move}
        onPointerLeave={leave}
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
            <span className="tag">{a.category}</span>

            <h2 title={a.title}>
              {/* This link covers the whole card, so clicking it opens the article. */}
              <Link className="fx-link" to={`/post/${a.slug}`} reloadDocument>{a.title}</Link>
            </h2>

            <div className="article-card-desc" ref={descRef}>
              <p className="fx-desc fx-visible">
                {cut === null ? text : (
                  <>
                    {cut}...{' '}
                    <button
                      type="button"
                      className="fx-more"
                      aria-haspopup="dialog"
                      onClick={() => setFrom(cardRef.current.getBoundingClientRect())}
                    >
                      Read more
                    </button>
                  </>
                )}
              </p>
              {/* Invisible copy: reserves up to 3 lines. */}
              <p className="article-card-desc-sizer" aria-hidden="true">{text}</p>
            </div>
          </div>

          <div className="meta article-card-meta">
            <span className="article-card-author" title={author}>{author}</span>
            <span className="article-card-date">
              {fmtDate(a.created_at)}
              {a.read_time && ` · ${a.read_time}`}
            </span>
          </div>
        </div>
      </article>

      {from && createPortal(
        <ExpandedCard a={a} author={author} from={from} onClosed={() => setFrom(null)} />,
        document.body
      )}
    </>
  );
}
