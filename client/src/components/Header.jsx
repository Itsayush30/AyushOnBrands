import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

// CHANGED: line icons for the dark/light switch (same style as the social icons), instead of emoji.
// They use currentColor, so the colour is controlled from CSS (see .hd nav button in styles.css).
const MoonIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);
const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

export default function Header({ dark, toggle }) {
  const [pct, setPct] = useState(0);
  const { user, logout, openAuth } = useAuth();
  const onPost = useLocation().pathname.startsWith('/post/');
  useEffect(() => {
    const f = () => {
      const h = document.documentElement, m = h.scrollHeight - h.clientHeight;
      setPct(m > 0 ? Math.min(100, (h.scrollTop / m) * 100) : 0);
    };
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  const cls = ({ isActive }) => (isActive ? 'on' : '');
  return (
    <header className="hd">
      <div className="w">
        <Link className="logo" to="/" reloadDocument>ayushonbrands<span>.com</span></Link>
        <nav>
          <NavLink to="/" end className={cls} reloadDocument>Home</NavLink>
          <NavLink to="/insights" className={cls} reloadDocument>Insights</NavLink>
          <NavLink to="/categories" className={cls} reloadDocument>Categories</NavLink>
          <NavLink to="/about" className={cls} reloadDocument>About</NavLink>
          <NavLink to="/write-for-us" className={cls} reloadDocument>Write for Us</NavLink>
          <NavLink to="/contact" className={cls} reloadDocument>Contact</NavLink>
          {/* CHANGED: shows a sun in dark mode (click for light) and a moon in light mode (click for dark) */}
          <button type="button" onClick={toggle} aria-label="Toggle dark mode" title={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
        </nav>
        <div className="hau">
          {user ? (
            <>
              <span className="hu" title={user.email}><i>{user.name.charAt(0).toUpperCase()}</i><em>{user.name.split(' ')[0]}</em></span>
              <button type="button" className="hb" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <button type="button" className="hb" onClick={() => openAuth('login')}>Log in</button>
              <button type="button" className="hb fill" onClick={() => openAuth('signup')}>Sign up</button>
            </>
          )}
        </div>
      </div>
      {onPost && <div className="pb"><i style={{ width: pct + '%' }} /></div>}
    </header>
  );
}