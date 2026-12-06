import { useState } from 'react';
import { SITE } from '../config.js';
import { api } from '../api.js';

export default function Contact() {
  const [f, setF] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try { await api.contact(f); setStatus('Thanks! Your message has been sent.'); setF({ name: '', email: '', message: '' }); }
    catch (err) { setStatus(err.message); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <section className="about">
      <h1>Get in touch</h1>
      <p>Have a thought, a question or an idea to discuss? I’d love to hear from you.</p>
      <form className="cf" onSubmit={submit}>
        <input placeholder="Your name" value={f.name} onChange={set('name')} required />
        <input type="email" placeholder="Your email" value={f.email} onChange={set('email')} required />
        <textarea rows={5} placeholder="Your message" value={f.message} onChange={set('message')} required />
        <button className="btn" type="submit">Send message</button>
        {status && <small>{status}</small>}
      </form>
      <div className="ct">
        <a href={`mailto:${SITE.mail}`}><small>Email</small><b>{SITE.mail}</b></a>
        <a href={`tel:+91${SITE.tel}`}><small>Phone</small><b>+91 {SITE.tel}</b></a>
        <a href={SITE.li} target="_blank" rel="noopener noreferrer"><small>LinkedIn</small><b>linkedin.com/in/ayushg30</b></a>
        <a href={SITE.ig} target="_blank" rel="noopener noreferrer"><small>Instagram</small><b>@butwhygupta</b></a>
      </div>
    </section>
  );
}
