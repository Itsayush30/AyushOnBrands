import { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import CoffeeModal from './components/CoffeeModal.jsx';
import FeedbackModal from './components/FeedbackModal.jsx';
import { useAuth } from './auth/AuthContext.jsx';
import Contribute from './pages/Contribute.jsx';
import Home from './pages/Home.jsx';
import Insights from './pages/Insights.jsx';
import Categories from './pages/Categories.jsx';
import Post from './pages/Post.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import Admin from './pages/Admin.jsx';
import AdminErrorBoundary from './components/AdminErrorBoundary.jsx';
import ResetPassword from './pages/ResetPassword.jsx';

export default function App() {
  const [coffee, setCoffee] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const { user, openAuth } = useAuth();
  const [dark, setDark] = useState(() => localStorage.getItem('iub-theme-v2') !== 'light');
  const { pathname } = useLocation();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
localStorage.setItem('iub-theme-v2', dark ? 'dark' : 'light');  }, [dark]);
  useEffect(() => window.scrollTo(0, 0), [pathname]);

  const openCoffee = () => setCoffee(true);
  // Feedback is for logged-in readers: guests get the login pop-up first, then the form opens.
  const openFeedback = () => user
    ? setFeedback(true)
    : openAuth('login', 'Please log in first to share your feedback.', () => setFeedback(true));
  return (
    <>
      <Header dark={dark} toggle={() => setDark(!dark)} />
      <main>
        <Routes>
          <Route path="/write-for-us" element={<Contribute />} />
          <Route path="/" element={<Home openCoffee={openCoffee} />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/post/:slug" element={<Post openCoffee={openCoffee} />} />
          <Route path="/about" element={<About openCoffee={openCoffee} />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/admin" element={<AdminErrorBoundary><Admin /></AdminErrorBoundary>} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="*" element={<div className="about"><h1>Page not found</h1></div>} />
        </Routes>
      </main>
      <Footer openCoffee={openCoffee} openFeedback={openFeedback} />
      {!pathname.startsWith('/admin') && (
        <button type="button" className="fab" onClick={openFeedback} aria-label="Send feedback"><span aria-hidden="true">💬</span> Feedback</button>
      )}
      {coffee && <CoffeeModal close={() => setCoffee(false)} />}
      {feedback && <FeedbackModal close={() => setFeedback(false)} />}
    </>
  );
}
