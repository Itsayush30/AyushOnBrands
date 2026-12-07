import { SITE } from '../config.js';

// Line icons (same style as the rest of the site). They use currentColor, so they follow light/dark mode and hover colours.
const Svg = ({ children }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export default function Social() {
  return (
    <div className="sl">
      <a href={SITE.li} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn">
        <Svg>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M8 11v6M8 7.5v.01M12 17v-6M12 13c0-1.5 1-2 2-2s2 .8 2 2.5V17" />
        </Svg>
      </a>
      <a href={SITE.ig} target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">
        <Svg>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
        </Svg>
      </a>
      <a href={`mailto:${SITE.mail}`} aria-label="Email" title="Email">
        <Svg>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </Svg>
      </a>
    </div>
  );
}