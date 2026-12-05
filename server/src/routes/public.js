import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query, one, run, CATEGORIES } from '../db.js';
import { login } from '../auth.js';
import { text } from '../sanitize.js';

const r = Router();
const strict = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
// Express 4 does not catch async errors by itself, so wrap handlers.
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

r.get('/categories', h(async (_req, res) => {
  const rows = await query('SELECT category, COUNT(*) AS n FROM articles WHERE published=1 GROUP BY category');
  const map = Object.fromEntries(rows.map((x) => [x.category, x.n]));
  res.json(CATEGORIES.map((name) => ({ name, count: map[name] || 0 })));
}));

r.get('/articles', h(async (req, res) => {
  const { category, q } = req.query;
  let sql = 'SELECT id,slug,title,category,excerpt,image,read_time,views,created_at FROM articles WHERE published=1';
  const args = [];
  if (category && category !== 'All') { sql += ' AND category=?'; args.push(String(category)); }
  if (q) { sql += ' AND (title LIKE ? OR excerpt LIKE ? OR category LIKE ?)'; const l = `%${q}%`; args.push(l, l, l); }
  sql += ' ORDER BY created_at DESC, id DESC';
  res.json(await query(sql, args));
}));

r.get('/articles/:slug', h(async (req, res) => {
  const a = await one('SELECT * FROM articles WHERE slug=? AND published=1', [req.params.slug]);
  if (!a) return res.status(404).json({ error: 'Not found' });
  await run('UPDATE articles SET views=views+1 WHERE id=?', [a.id]);
  res.json(a);
}));

r.get('/articles/:slug/comments', h(async (req, res) => {
  res.json(await query(`SELECT c.id,c.name,c.\`text\`,c.created_at FROM comments c JOIN articles a ON a.id=c.article_id
    WHERE a.slug=? AND c.approved=1 ORDER BY c.created_at DESC`, [req.params.slug]));
}));

r.post('/articles/:slug/comments', strict, h(async (req, res) => {
  const a = await one('SELECT id FROM articles WHERE slug=?', [req.params.slug]);
  if (!a) return res.status(404).json({ error: 'Not found' });
  const name = text(req.body.name, 60), body = text(req.body.text, 1000);
  if (!name || !body) return res.status(400).json({ error: 'Name and comment are required' });
  await run('INSERT INTO comments(article_id,name,`text`) VALUES(?,?,?)', [a.id, name, body]);
  res.status(201).json({ ok: true, message: 'Thanks! Your comment will appear after review.' });
}));

r.post('/contact', strict, h(async (req, res) => {
  const name = text(req.body.name, 80), email = text(req.body.email, 120), message = text(req.body.message, 3000);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !message) return res.status(400).json({ error: 'Please fill all fields correctly' });
  await run('INSERT INTO messages(name,email,message) VALUES(?,?,?)', [name, email, message]);
  res.status(201).json({ ok: true });
}));

r.post('/auth/login', strict, (req, res) => {
  const token = login(req.body.email, req.body.password);
  if (!token) return res.status(401).json({ error: 'Invalid credentials' });
  res.json({ token });
});

export default r;
