import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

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
          <NavLink to="/contact" className={cls} reloadDocument>Contact</NavLink>
          <button type="button" onClick={toggle} aria-label="Toggle dark mode">{dark ? '☀️' : '🌙'}</button>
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