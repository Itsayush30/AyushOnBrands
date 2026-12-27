import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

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
const MenuIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M3 6h18M3 12h18M3 18h18" />
  </svg>
);
const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

const links = [
  { to: '/', label: 'Home' },
  { to: '/insights', label: 'Insights' },
  { to: '/categories', label: 'Categories' },
  { to: '/about', label: 'About' },
  { to: '/write-for-us', label: 'Write for Us' },
  { to: '/contact', label: 'Contact' },
];
const quickLinks = links.filter(item => ['/', '/about', '/write-for-us', '/contact'].includes(item.to));
const cls = ({ isActive }) => isActive ? 'on' : '';

export default function Header({ dark, toggle }) {
  const [pct, setPct] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const closeButton = useRef(null);
  const drawer = useRef(null);
  const { user, logout, openAuth } = useAuth();
  const { pathname } = useLocation();
  const onPost = pathname.startsWith('/post/');

  useEffect(() => {
    const f = () => {
      const h = document.documentElement, m = h.scrollHeight - h.clientHeight;
      setPct(m > 0 ? Math.min(100, (h.scrollTop / m) * 100) : 0);
    };
    f();
    window.addEventListener('scroll', f, { passive: true });
    window.addEventListener('resize', f);
    return () => {
      window.removeEventListener('scroll', f);
      window.removeEventListener('resize', f);
    };
  }, [pathname]);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
      if (e.key === 'Tab' && drawer.current) {
        const items = Array.from(drawer.current.querySelectorAll('a[href], button:not([disabled])'));
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    const media = window.matchMedia('(min-width: 961px)');
    const onResize = () => { if (media.matches) setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    media.addEventListener('change', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      media.removeEventListener('change', onResize);
      menuButton.current?.focus();
    };
  }, [menuOpen]);

  const themeButton = (
    <button type="button" className="theme-switch" onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
  const account = (inDrawer = false) => (
    user ? (
      <>
        <span className="hu" title={user.email}><i>{(user.name || user.email || 'U').charAt(0).toUpperCase()}</i><em>{(user.name || user.email || 'User').split(' ')[0]}</em></span>
        <button type="button" className="hb" onClick={() => { if (inDrawer) setMenuOpen(false); logout(); }}>Log out</button>
      </>
    ) : (
      <>
        <button type="button" className="hb" onClick={() => { if (inDrawer) setMenuOpen(false); openAuth('login'); }}>Log in</button>
        <button type="button" className="hb fill" onClick={() => { if (inDrawer) setMenuOpen(false); openAuth('signup'); }}>Sign up</button>
      </>
    )
  );

  return (
    <header className="hd">
      <div className="w header-main">
        <Link className="logo" to="/" reloadDocument>ayushonbrands<span>.com</span></Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map(({ to, label }) => <NavLink key={to} to={to} end={to === '/'} className={cls} reloadDocument>{label}</NavLink>)}
          {themeButton}
        </nav>
        <div className="hau desktop-account">{account()}</div>
        <div className="mobile-actions">
          {user && (
            <span className="hu mobile-user" title={user.email}>
              <i>{(user.name || user.email || 'U').charAt(0).toUpperCase()}</i>
              <em>{(user.name || user.email || 'User').split(' ')[0]}</em>
            </span>
          )}
          {themeButton}
          <button type="button" className="menu-trigger" ref={menuButton}
            aria-label="Open navigation menu" aria-expanded={menuOpen} aria-controls="mobile-menu"
            onClick={() => setMenuOpen(true)}><MenuIcon /></button>
        </div>
      </div>
      <nav className="quick-nav" aria-label="Quick navigation">
        {quickLinks.map(({ to, label }) => <NavLink key={to} to={to} end={to === '/'} className={cls} reloadDocument>{label}</NavLink>)}
      </nav>
      {onPost && <div className="pb"><i style={{ width: pct + '%' }} /></div>}
      {menuOpen && (
        <div className="menu-overlay" onClick={() => setMenuOpen(false)}>
          <aside id="mobile-menu" className="mobile-drawer" ref={drawer} role="dialog" aria-modal="true"
            aria-label="Navigation menu" onClick={e => e.stopPropagation()}>
            <div className="drawer-head">
              <strong>Menu</strong>
              <button type="button" ref={closeButton} className="menu-trigger" aria-label="Close menu" onClick={() => setMenuOpen(false)}><CloseIcon /></button>
            </div>
            <nav className="drawer-links" aria-label="All pages">
              {links.map(({ to, label }) => <NavLink key={to} to={to} end={to === '/'} className={cls} reloadDocument onClick={() => setMenuOpen(false)}>{label}</NavLink>)}
            </nav>
            <div className="drawer-account">
              <span className="drawer-label">Account</span>
              {account(true)}
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
