import { useEffect, useMemo, useRef, useState } from 'react';
import { imgSrc } from '../api.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Fraunces:wght@600;700&family=Source+Sans+3:wght@400;600;700&display=swap';

// Defaults for the article body. Whatever CSS you write in your own HTML comes AFTER this and wins.
const baseCss = (dark) => `
*{box-sizing:border-box}
html,body{height:auto!important;min-height:0!important}
html{background:transparent!important}
body{margin:0;background:transparent;color:${dark ? '#e6eef6' : '#14283d'};font-family:'Source Sans 3',Arial,sans-serif;font-size:18px;line-height:1.7;overflow-y:hidden;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
img{max-width:100%;height:auto}
`;

// Shared style (saved once in Admin > article style) is scoped to #iub, so the article is wrapped in
// <div id="iub"><div class="body">…</div></div>. These overrides stop the page-level rules of that
// style (header offset, full-height, background) from adding blank space inside the frame.
const FRAME_FIX = '<style>#iub{padding-top:0!important;min-height:0!important;background:transparent!important}#iub .body{margin:0}</style>';

// Added last so pasted article styles cannot make the article wider than a phone screen.
const MOBILE_FIX = '<style>@media (max-width:600px){body{overflow-wrap:break-word}img,video,iframe{max-width:100%!important}pre{max-width:100%;overflow-x:auto}table{display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:auto;font-size:14px}th,td{padding:8px 6px!important}}</style>';

function buildDoc(html, dark, shared) {
  // Make /api/images/... links work even when the API is on another host.
  const imgBase = imgSrc('/api/images/');
  const src = String(html || '').replace(/(["'(=\s])\/api\/images\//g, (_m, c) => c + imgBase);
  const has = !!(shared && shared.trim());
  const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${has ? '' : `<link rel="stylesheet" href="${FONTS}">`}<style>${baseCss(dark)}</style>${has ? shared + FRAME_FIX : ''}${MOBILE_FIX}`;
  const open = has ? `<div id="iub"${dark ? ' class="dark"' : ''}><div class="body">` : '';
  const close = has ? '</div></div>' : '';
  const cls = dark ? ' class="dark"' : '';
  // You pasted a full page (<html>…</html>): keep it, and slot our defaults in first.
  if (/<html[\s>]/i.test(src) || /<!doctype/i.test(src)) {
    let out = src;
    if (/<head[^>]*>/i.test(out)) out = out.replace(/<head[^>]*>/i, (m) => m + head);
    else if (/<html[^>]*>/i.test(out)) out = out.replace(/<html[^>]*>/i, (m) => m + '<head>' + head + '</head>');
    else out = '<!doctype html><html><head>' + head + '</head><body>' + out + '</body></html>';
    if (has) out = out.replace(/<body([^>]*)>/i, (m) => m + open).replace(/<\/body>/i, close + '</body>');
    return out.replace(/<html([^>]*)>/i, (_m, a) => (dark ? `<html${/class=/i.test(a) ? a.replace(/class=(["'])/i, 'class=$1dark ') : a + ' class="dark"'}>` : `<html${a}>`));
  }
  // You pasted just the article markup: wrap it.
  return `<!doctype html><html${cls}><head>${head}</head><body>${open}${src}${close}</body></html>`;
}

/**
 * Shows an article body written as your own full HTML/CSS.
 * It lives in a sandboxed iframe, so your CSS cannot change the site header/footer
 * and the site CSS cannot change your design. Scripts are not executed (by design).
 */
export default function ArticleFrame({ html, head }) {
  const ref = useRef(null);
  const [height, setHeight] = useState(300);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  // follow the site's dark/light switch
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);

  const doc = useMemo(() => buildDoc(html, dark, head), [html, dark, head]);

  // Grow/shrink the frame to exactly fit the content, so the page scrolls as one.
  const roRef = useRef(null);
  const guard = useRef({ n: 0, t: Date.now() });
  const measure = () => {
    const d = ref.current && ref.current.contentDocument;
    if (!d || !d.documentElement) return;
    const g = guard.current;
    if (Date.now() - g.t > 1000) { g.t = Date.now(); g.n = 0; }
    if (++g.n > 40) return; // safety: stops a layout that keeps growing itself (e.g. 100vh blocks)
    const h = Math.ceil(d.documentElement.getBoundingClientRect().height);
    if (h > 0) setHeight((old) => (Math.abs(old - h) > 1 ? h : old));
  };
  const onLoad = () => {
    const d = ref.current && ref.current.contentDocument;
    if (!d || !d.documentElement) return;
    roRef.current && roRef.current.disconnect();
    measure();
    roRef.current = new ResizeObserver(measure);
    roRef.current.observe(d.documentElement);
    if (d.body) roRef.current.observe(d.body);
    // open outside links in a new tab; #anchors keep scrolling inside the article
    d.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (a && /^https?:/i.test(a.getAttribute('href') || '')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    });
  };
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => { window.removeEventListener('resize', measure); roRef.current && roRef.current.disconnect(); };
  }, []);

  return (
    <iframe
      ref={ref}
      className="af"
      title="Article"
      srcDoc={doc}
      onLoad={onLoad}
      scrolling="no"
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      style={{ height }}
    />
  );
}