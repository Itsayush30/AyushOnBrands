import { useState } from 'react';

export default function Share({ title }) {
  const [copied, setCopied] = useState(false);
  const url = window.location.href, t = encodeURIComponent(title);
  const copy = async () => { try { await navigator.clipboard.writeText(url); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1800); };
  return (
    <div className="shr">
      <span>Share</span>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
      <a href={`https://wa.me/?text=${t}%20${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <button type="button" onClick={copy}>{copied ? 'Copied!' : 'Copy link'}</button>
    </div>
  );
}
