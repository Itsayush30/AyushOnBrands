import sanitizeHtml from 'sanitize-html';

// Turn bare URLs in text nodes into clickable links without touching HTML attributes or existing anchors.
const linkifyPlainUrls = (html) => {
  let insideAnchor = false;
  return String(html ?? '').split(/(<[^>]*>)/g).map((part) => {
    if (part.startsWith('<')) {
      if (/^<\s*a\b/i.test(part)) insideAnchor = true;
      if (/^<\s*\/\s*a\b/i.test(part)) insideAnchor = false;
      return part;
    }
    if (insideAnchor) return part;
    return part.replace(/https?:\/\/[^\s<>\"']+/gi, (raw) => {
      const url = raw.replace(/[.,!?;:]+$/, '');
      const trailing = raw.slice(url.length);
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>${trailing}`;
    });
  }).join('');
};

// Keeps your custom classes (def, two, box, tw, st, eq, res, end, cap, sign) so layouts survive.
export const cleanBody = (html) =>
  sanitizeHtml(linkifyPlainUrls(html), {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['h1', 'h2', 'h3', 'img', 'span', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td']),
    allowedAttributes: { '*': ['class'], a: ['href', 'target', 'rel'], img: ['src', 'alt', 'loading'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) }
  });

export const text = (s, max) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, max);
export const slugify = (s) =>
  String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
