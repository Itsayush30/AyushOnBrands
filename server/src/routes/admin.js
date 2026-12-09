import express, { Router } from 'express';
import { query, one, run, CATEGORIES } from '../db.js';
import { requireAdmin } from '../auth.js';
import { cleanBody, text, slugify } from '../sanitize.js';
import { enqueueArticleCampaign } from '../emailQueue.js';

const r = Router();
r.use(requireAdmin);
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function parse(b) {
  const title = text(b.title, 200);
  const custom = !!b.custom_html;
  const category = CATEGORIES.includes(b.category) ? b.category : null;
  if (!title || !category) return { error: 'Title and a valid category are required' };
  return {
    title, category,
    slug: slugify(b.slug || title),
    excerpt: text(b.excerpt, 400),
    image: text(b.image, 500),
    // Custom HTML is YOUR own page design, stored exactly as pasted (only you can save it; readers see it in a sandboxed frame).
    body: custom ? String(b.body || '') : cleanBody(b.body || ''),
    custom_html: custom ? 1 : 0,
    read_time: text(b.read_time || '5 min read', 30),
    published: b.published ? 1 : 0,
    email_notify: b.email_notify ? 1 : 0
  };
}
const isDup = (e) => e && e.code === 'ER_DUP_ENTRY';

async function createCampaign(articleId) {
  const existing = await one('SELECT id FROM email_campaigns WHERE article_id=?', [articleId]);
  if (existing) return;
  await run("INSERT INTO email_campaigns(article_id,status) VALUES(?,'queued')", [articleId]);
  try { await enqueueArticleCampaign(articleId); }
  catch (e) { await run("UPDATE email_campaigns SET status='failed',last_error=? WHERE article_id=?", [String(e.message).slice(0,500), articleId]); throw e; }
}

// Cover image upload: the file goes into the `images` table; the article stores /api/images/<id>.
const sniff = (b) => {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b.length > 12 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 12 && b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') return 'image/webp';
  if (b.length > 12 && b.slice(0, 3).toString() === 'GIF') return 'image/gif';
  return null;
};
r.post('/images', express.raw({ type: 'image/*', limit: '8mb' }), h(async (req, res) => {
  const buf = req.body;
  const mime = Buffer.isBuffer(buf) ? sniff(buf) : null;
  if (!mime) return res.status(400).json({ error: 'Please upload a JPG, PNG, WEBP or GIF image (max 8 MB)' });
  const info = await run('INSERT INTO images(mime,data) VALUES(?,?)', [mime, buf]);
  res.status(201).json({ id: info.insertId, url: `/api/images/${info.insertId}` });
}));

r.get('/articles', h(async (_req, res) =>
  res.json(await query('SELECT id,slug,title,category,published,views,created_at,email_notify FROM articles ORDER BY created_at DESC, id DESC'))));

r.get('/articles/:id', h(async (req, res) => {
  const a = await one('SELECT * FROM articles WHERE id=?', [req.params.id]);
  a ? res.json(a) : res.status(404).json({ error: 'Not found' });
}));

r.post('/articles', h(async (req, res) => {
  const a = parse(req.body);
  if (a.error) return res.status(400).json(a);
  try {
    const info = await run(`INSERT INTO articles(slug,title,category,excerpt,image,body,custom_html,read_time,published,email_notify)
      VALUES(:slug,:title,:category,:excerpt,:image,:body,:custom_html,:read_time,:published,:email_notify)`, a);
    if (a.published && a.email_notify) await createCampaign(info.insertId);
    res.status(201).json({ id: info.insertId, slug: a.slug });
  } catch (e) { if (isDup(e)) return res.status(409).json({ error: 'Slug already exists' }); throw e; }
}));

r.put('/articles/:id', h(async (req, res) => {
  const a = parse(req.body);
  if (a.error) return res.status(400).json(a);
  try {
    await run(`UPDATE articles SET slug=:slug,title=:title,category=:category,excerpt=:excerpt,image=:image,
      body=:body,custom_html=:custom_html,read_time=:read_time,published=:published,email_notify=:email_notify WHERE id=:id`, { ...a, id: req.params.id });
    if (a.published && a.email_notify) await createCampaign(Number(req.params.id));
    res.json({ ok: true });
  } catch (e) { if (isDup(e)) return res.status(409).json({ error: 'Slug already exists' }); throw e; }
}));

r.delete('/articles/:id', h(async (req, res) => { await run('DELETE FROM articles WHERE id=?', [req.params.id]); res.json({ ok: true }); }));

// Shared article style (your <link>/<style> block). Applied to every custom-HTML article.
r.get('/settings/article-style', h(async (_req, res) => {
  const row = await one("SELECT v FROM settings WHERE k='article_style'");
  res.json({ css: row ? row.v : '' });
}));
r.put('/settings/article-style', h(async (req, res) => {
  await run("INSERT INTO settings(k,v) VALUES('article_style',?) ON DUPLICATE KEY UPDATE v=VALUES(v)", [String(req.body.css || '')]);
  res.json({ ok: true });
}));

// Registered reader accounts with their newsletter preference and on-site activity counts.
// Never return password hashes, reset tokens, or authentication secrets to the admin UI.
r.get('/users', h(async (_req, res) => res.json(await query(`
  SELECT u.id, u.name, u.email, u.created_at,
    CASE WHEN s.status = 'subscribed' THEN 'subscribed'
         WHEN s.status = 'unsubscribed' THEN 'unsubscribed'
         ELSE 'not_subscribed' END AS subscription_status,
    s.consent_at, s.unsubscribed_at, s.source AS subscription_source,
    (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id) AS comments_count,
    (SELECT COUNT(*) FROM feedback f WHERE f.user_id = u.id) AS feedback_count
  FROM users u
  LEFT JOIN subscribers s ON s.email = u.email
  ORDER BY u.created_at DESC, u.id DESC
`))));

r.get('/subscribers', h(async (_req, res) => res.json(await query('SELECT id,email,status,consent_at,unsubscribed_at,source,created_at FROM subscribers ORDER BY created_at DESC'))));
r.get('/campaigns', h(async (_req, res) => res.json(await query(`SELECT c.*,a.title FROM email_campaigns c JOIN articles a ON a.id=c.article_id ORDER BY c.created_at DESC`))));
r.post('/campaigns/:articleId/retry', h(async (req, res) => {
  const id = Number(req.params.articleId);
  const campaign = await one("SELECT id,status FROM email_campaigns WHERE article_id=?", [id]);
  if (!campaign || campaign.status !== 'failed') return res.status(400).json({ error: 'Only failed campaigns can be retried.' });
  await run("UPDATE email_campaigns SET status='queued',last_error=NULL,completed_at=NULL WHERE article_id=?", [id]);
  try { await enqueueArticleCampaign(id); res.json({ ok: true }); }
  catch (e) { await run("UPDATE email_campaigns SET status='failed',last_error=? WHERE article_id=?", [String(e.message).slice(0,500),id]); throw e; }
}));

r.get('/comments', h(async (_req, res) =>
  res.json(await query('SELECT c.*, a.title AS article FROM comments c JOIN articles a ON a.id=c.article_id ORDER BY c.approved ASC, c.created_at DESC'))));
r.patch('/comments/:id', h(async (req, res) => { await run('UPDATE comments SET approved=? WHERE id=?', [req.body.approved ? 1 : 0, req.params.id]); res.json({ ok: true }); }));
r.delete('/comments/:id', h(async (req, res) => { await run('DELETE FROM comments WHERE id=?', [req.params.id]); res.json({ ok: true }); }));

r.get('/messages', h(async (_req, res) => res.json(await query('SELECT * FROM messages ORDER BY created_at DESC'))));
r.delete('/messages/:id', h(async (req, res) => { await run('DELETE FROM messages WHERE id=?', [req.params.id]); res.json({ ok: true }); }));

r.get('/feedback', h(async (_req, res) => res.json(await query('SELECT * FROM feedback ORDER BY created_at DESC'))));
r.delete('/feedback/:id', h(async (req, res) => { await run('DELETE FROM feedback WHERE id=?', [req.params.id]); res.json({ ok: true }); }));

export default r;
