import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { fmtDate, imgSrc } from '../api.js';

// The enlarged card. It grows out of the small card and shrinks back into it.
export default function ExpandedCard({ a, author, from, onClosed }) {
  const ref = useRef(null);
  const closing = useRef(false);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Keyframe that makes the big panel look exactly like the small card's slot.
  const small = () => {
    const to = ref.current.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const x = Math.max(0, (to.width - from.width) / 2);
    const y = Math.max(0, (to.height - from.height) / 2);
    return {
      transform: `perspective(1400px) translate(${dx}px, ${dy}px) rotateY(-28deg)`,
      clipPath: `inset(${y}px ${x}px round 16px)`,
      opacity: 0.4
    };
  };
  const big = {
    transform: 'perspective(1400px) translate(0px, 0px) rotateY(0deg)',
    clipPath: 'inset(0px 0px round 24px)',
    opacity: 1
  };

  useEffect(() => {
    const d = ref.current;
    if (!d.open) d.showModal(); // traps focus and handles the Esc key
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!calm) d.animate([small(), big], { duration: 650, easing: 'cubic-bezier(.2,1.15,.3,1)' });
    return () => { document.body.style.overflow = prev; };
  }, []);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const d = ref.current;
    const done = () => { d.close(); onClosed(); };
    if (calm) return done();
    d.classList.add('fx-closing');
    d.animate([big, small()], { duration: 380, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' })
      .onfinish = done;
  };

  return (
    <dialog
      ref={ref}
      className="fx-dialog"
      aria-label={a.title}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClose={onClosed}
      onClick={(e) => { if (e.target === ref.current) close(); }}
    >
      <div className="fx-panel">
        <button type="button" className="fx-x" onClick={close} aria-label="Close">✕</button>
        <div className="fx-media"><img src={imgSrc(a.image)} alt="" /></div>
        <div className="fx-body">
          <span className="tag">{a.category}</span>
          <h2>{a.title}</h2>
          <p className="fx-full">
            {(a.excerpt || '').split(/\s+/).map((w, i) => (
              <span key={i} style={{ animationDelay: `${300 + Math.min(i * 22, 1100)}ms` }}>{w} </span>
            ))}
          </p>
          <p className="fx-meta"><b>{author}</b> {fmtDate(a.created_at)}{a.read_time && ` · ${a.read_time}`}</p>
          <Link className="fx-go" to={`/post/${a.slug}`} reloadDocument>Read full article</Link>
        </div>
      </div>
    </dialog>
  );
}
