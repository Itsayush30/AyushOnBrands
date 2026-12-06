import { SITE } from '../config.js';

export default function Social() {
  return (
    <div className="sl">
      <a href={SITE.li} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">in</a>
      <a href={SITE.ig} target="_blank" rel="noopener noreferrer" aria-label="Instagram">ig</a>
      <a href={`mailto:${SITE.mail}`} aria-label="Email">@</a>
    </div>
  );
}
