import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';

export default function Header({ dark, toggle }) {
  const [pct, setPct] = useState(0);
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
        <Link className="logo" to="/">ayushonbrands<span>.com</span></Link>
        <nav>
          <NavLink to="/" end className={cls}>Home</NavLink>
          <NavLink to="/insights" className={cls}>Insights</NavLink>
          <NavLink to="/categories" className={cls}>Categories</NavLink>
          <NavLink to="/about" className={cls}>About</NavLink>
          <NavLink to="/contact" className={cls}>Contact</NavLink>
          <button type="button" onClick={toggle} aria-label="Toggle dark mode">{dark ? '☀️' : '🌙'}</button>
        </nav>
      </div>
      {onPost && <div className="pb"><i style={{ width: pct + '%' }} /></div>}
    </header>
  );
}
