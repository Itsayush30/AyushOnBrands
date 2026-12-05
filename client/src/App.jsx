import { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import CoffeeModal from './components/CoffeeModal.jsx';
import Home from './pages/Home.jsx';
import Insights from './pages/Insights.jsx';
import Categories from './pages/Categories.jsx';
import Post from './pages/Post.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  const [coffee, setCoffee] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('iub-theme') === 'dark');
  const { pathname } = useLocation();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('iub-theme', dark ? 'dark' : 'light');
  }, [dark]);
  useEffect(() => window.scrollTo(0, 0), [pathname]);

  const openCoffee = () => setCoffee(true);
  return (
    <>
      <Header dark={dark} toggle={() => setDark(!dark)} />
      <main>
        <Routes>
          <Route path="/" element={<Home openCoffee={openCoffee} />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/post/:slug" element={<Post openCoffee={openCoffee} />} />
          <Route path="/about" element={<About openCoffee={openCoffee} />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<div className="about"><h1>Page not found</h1></div>} />
        </Routes>
      </main>
      <Footer openCoffee={openCoffee} />
      {coffee && <CoffeeModal close={() => setCoffee(false)} />}
    </>
  );
}
