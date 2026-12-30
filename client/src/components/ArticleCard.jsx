import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fmtDate, imgSrc } from '../api.js';

export default function ArticleCard({ a }) {
  const [ready, setReady] = useState(false);

  const descRef = useRef(null);
  const [lines, setLines] = useState(3);

  const author = a.author_name?.trim() || 'Ayush Gupta';

  // Fit as many whole description lines as the card has room for. The CSS
  // clamp then adds "..." only when the text is longer than those lines.
  useLayoutEffect(() => {
    const box = descRef.current;
    if (!box) return undefined;

    const fit = () => {
      const lineHeight = parseFloat(getComputedStyle(box.firstElementChild).lineHeight);
      // +1px absorbs sub-pixel rounding in the measured height
      if (lineHeight) setLines(Math.max(1, Math.floor((box.clientHeight + 1) / lineHeight)));
    };

    fit();
    // Re-fit when the row height changes (resize, image load, font load).
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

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

          <div className="article-card-desc" ref={descRef}>
            {/* Visible text: fills whatever height the card has. */}
            <p
              className="article-card-desc-text"
              style={{ '--article-description-lines': lines }}
            >
              {a.excerpt}
            </p>

            {/* Invisible copy: reserves up to 3 lines, so a long excerpt
                never makes the card itself taller. */}
            <p className="article-card-desc-sizer" aria-hidden="true">
              {a.excerpt}
            </p>
          </div>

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