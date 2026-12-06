import { Router } from 'express';
import { query, one, run, CATEGORIES } from '../db.js';
import { requireAdmin } from '../auth.js';
import { cleanBody, text, slugify } from '../sanitize.js';

const r = Router();
r.use(requireAdmin);
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function parse(b) {
  const title = text(b.title, 200);
  const category = CATEGORIES.includes(b.category) ? b.category : null;
  if (!title || !category) return { error: 'Title and a valid category are required' };
  return {
    title, category,
    slug: slugify(b.slug || title),
    excerpt: text(b.excerpt, 400),
    image: text(b.image, 500),
    body: cleanBody(b.body || ''),
    read_time: text(b.read_time || '5 min read', 30),
    published: b.published ? 1 : 0
  };
}
const isDup = (e) => e && e.code === 'ER_DUP_ENTRY';

r.get('/articles', h(async (_req, res) =>
  res.json(await query('SELECT id,slug,title,category,published,views,created_at FROM articles ORDER BY created_at DESC, id DESC'))));

r.get('/articles/:id', h(async (req, res) => {
  const a = await one('SELECT * FROM articles WHERE id=?', [req.params.id]);
  a ? res.json(a) : res.status(404).json({ error: 'Not found' });
}));

r.post('/articles', h(async (req, res) => {
  const a = parse(req.body);
  if (a.error) return res.status(400).json(a);
  try {
    const info = await run(`INSERT INTO articles(slug,title,category,excerpt,image,body,read_time,published)
      VALUES(:slug,:title,:category,:excerpt,:image,:body,:read_time,:published)`, a);
    res.status(201).json({ id: info.insertId, slug: a.slug });
  } catch (e) { if (isDup(e)) return res.status(409).json({ error: 'Slug already exists' }); throw e; }
}));

r.put('/articles/:id', h(async (req, res) => {
  const a = parse(req.body);
  if (a.error) return res.status(400).json(a);
  try {
    await run(`UPDATE articles SET slug=:slug,title=:title,category=:category,excerpt=:excerpt,image=:image,
      body=:body,read_time=:read_time,published=:published WHERE id=:id`, { ...a, id: req.params.id });
    res.json({ ok: true });
  } catch (e) { if (isDup(e)) return res.status(409).json({ error: 'Slug already exists' }); throw e; }
}));

r.delete('/articles/:id', h(async (req, res) => { await run('DELETE FROM articles WHERE id=?', [req.params.id]); res.json({ ok: true }); }));

r.get('/comments', h(async (_req, res) =>
  res.json(await query('SELECT c.*, a.title AS article FROM comments c JOIN articles a ON a.id=c.article_id ORDER BY c.approved ASC, c.created_at DESC'))));
r.patch('/comments/:id', h(async (req, res) => { await run('UPDATE comments SET approved=? WHERE id=?', [req.body.approved ? 1 : 0, req.params.id]); res.json({ ok: true }); }));
r.delete('/comments/:id', h(async (req, res) => { await run('DELETE FROM comments WHERE id=?', [req.params.id]); res.json({ ok: true }); }));

r.get('/messages', h(async (_req, res) => res.json(await query('SELECT * FROM messages ORDER BY created_at DESC'))));
r.delete('/messages/:id', h(async (req, res) => { await run('DELETE FROM messages WHERE id=?', [req.params.id]); res.json({ ok: true }); }));

r.get('/feedback', h(async (_req, res) => res.json(await query('SELECT * FROM feedback ORDER BY created_at DESC'))));
r.delete('/feedback/:id', h(async (req, res) => { await run('DELETE FROM feedback WHERE id=?', [req.params.id]); res.json({ ok: true }); }));

export default r;
