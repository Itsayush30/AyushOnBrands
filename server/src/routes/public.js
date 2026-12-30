import { Router } from 'express';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { query, one, run, CATEGORIES, FEEDBACK_CATS } from '../db.js';
import { login } from '../auth.js';
import { requireUser, signUserToken, hashPassword, checkPassword, publicUser } from '../userAuth.js';
import { text } from '../sanitize.js';
import { sendPasswordReset, sendUnsubscribeConfirmation } from '../email.js';

const r = Router();

const strict = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false
});

const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false
});

const feedbackLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false
});

const EMAIL = /^\S+@\S+\.\S+$/;

// Express 4 does not catch async errors by itself.
const h = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// --------------------------------------------------
// ARTICLE IMAGES
// --------------------------------------------------

// Serves uploaded cover images straight from the database.
r.get('/images/:id', h(async (req, res) => {
  const img = await one(
    'SELECT mime,data FROM images WHERE id=?',
    [Number(req.params.id) || 0]
  );

  if (!img) {
    return res.status(404).json({ error: 'Not found' });
  }

  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type(img.mime).send(img.data);
}));

// --------------------------------------------------
// CATEGORIES
// --------------------------------------------------

r.get('/categories', h(async (_req, res) => {
  const rows = await query(
    'SELECT category, COUNT(*) AS n FROM articles WHERE published=1 GROUP BY category'
  );

  const map = Object.fromEntries(
    rows.map((x) => [x.category, x.n])
  );

  res.json(
    CATEGORIES.map((name) => ({
      name,
      count: map[name] || 0
    }))
  );
}));

// --------------------------------------------------
// ARTICLES LIST
// UPDATED: Include author name for homepage article cards
// --------------------------------------------------

r.get('/articles', h(async (req, res) => {
  const { category, q } = req.query;

  let sql = `
    SELECT
      a.id,
      a.slug,
      a.title,
      a.category,
      a.excerpt,
      a.image,
      a.read_time,
      a.views,
      a.created_at,
      COALESCE(
        (
          SELECT aa.name
          FROM article_authors aa
          WHERE aa.article_id = a.id
          LIMIT 1
        ),
        'Ayush Gupta'
      ) AS author_name
    FROM articles a
    WHERE a.published = 1
  `;

  const args = [];

  if (category && category !== 'All') {
    sql += ' AND a.category=?';
    args.push(String(category));
  }

  if (q) {
    sql += `
      AND (
        a.title LIKE ?
        OR a.excerpt LIKE ?
        OR a.category LIKE ?
      )
    `;

    const l = `%${q}%`;
    args.push(l, l, l);
  }

  sql += ' ORDER BY a.created_at DESC, a.id DESC';

  res.json(await query(sql, args));
}));

// --------------------------------------------------
// SINGLE ARTICLE
// --------------------------------------------------

r.get('/articles/:slug', h(async (req, res) => {
  const a = await one(
    'SELECT * FROM articles WHERE slug=? AND published=1',
    [req.params.slug]
  );

  if (!a) {
    return res.status(404).json({ error: 'Not found' });
  }

  await run(
    'UPDATE articles SET views=views+1 WHERE id=?',
    [a.id]
  );

  a.author = await one(
    'SELECT name,title,bio,photo,linkedin,upi,qr FROM article_authors WHERE article_id=?',
    [a.id]
  ) || null;

  if (a.custom_html) {
    const st = await one(
      "SELECT v FROM settings WHERE k='article_style'"
    );

    a.global_style = st ? st.v : '';
  }

  res.json(a);
}));

// --------------------------------------------------
// ARTICLE COMMENTS
// --------------------------------------------------

r.get('/articles/:slug/comments', h(async (req, res) => {
  res.json(await query(
    `SELECT c.id,c.name,c.\`text\`,c.created_at
     FROM comments c
     JOIN articles a ON a.id=c.article_id
     WHERE a.slug=? AND c.approved=1
     ORDER BY c.created_at DESC`,
    [req.params.slug]
  ));
}));

// Only logged-in readers can comment.
r.post('/articles/:slug/comments', requireUser, strict, h(async (req, res) => {
  const a = await one(
    'SELECT id FROM articles WHERE slug=?',
    [req.params.slug]
  );

  if (!a) {
    return res.status(404).json({ error: 'Not found' });
  }

  const body = text(req.body.text, 1000);

  if (!body) {
    return res.status(400).json({
      error: 'Please write a comment first'
    });
  }

  await run(
    'INSERT INTO comments(article_id,user_id,name,`text`,approved) VALUES(?,?,?,?,1)',
    [a.id, req.user.id, req.user.name, body]
  );

  res.status(201).json({
    ok: true,
    message: 'Thanks! Your comment is live.'
  });
}));

// --------------------------------------------------
// FEEDBACK
// --------------------------------------------------

r.post('/feedback', requireUser, feedbackLimit, h(async (req, res) => {
  const rating = Number(req.body.rating);

  const category = FEEDBACK_CATS.includes(req.body.category)
    ? req.body.category
    : null;

  const message = text(req.body.message, 2000);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({
      error: 'Please choose a star rating'
    });
  }

  if (!category) {
    return res.status(400).json({
      error: 'Please choose a feedback type'
    });
  }

  if (message.length < 3) {
    return res.status(400).json({
      error: 'Please write a few words of feedback'
    });
  }

  await run(
    'INSERT INTO feedback(user_id,name,email,rating,category,message) VALUES(?,?,?,?,?,?)',
    [req.user.id, req.user.name, req.user.email, rating, category, message]
  );

  res.status(201).json({ ok: true });
}));

// --------------------------------------------------
// CONTACT
// --------------------------------------------------

r.post('/contact', strict, h(async (req, res) => {
  const name = text(req.body.name, 80);
  const email = text(req.body.email, 120);
  const message = text(req.body.message, 3000);

  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !message) {
    return res.status(400).json({
      error: 'Please fill all fields correctly'
    });
  }

  await run(
    'INSERT INTO messages(name,email,message) VALUES(?,?,?)',
    [name, email, message]
  );

  res.status(201).json({ ok: true });
}));

// --------------------------------------------------
// READER ACCOUNTS — SIGNUP
// --------------------------------------------------

r.post('/users/signup', authLimit, h(async (req, res) => {
  const name = text(req.body.name, 60);
  const email = text(req.body.email, 120).toLowerCase();
  const password = String(req.body.password ?? '');

  if (!name) {
    return res.status(400).json({
      error: 'Please enter your name'
    });
  }

  if (!EMAIL.test(email)) {
    return res.status(400).json({
      error: 'Please enter a valid email address'
    });
  }

  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({
      error: 'Password must be 8 to 72 characters'
    });
  }

  let info;

  try {
    info = await run(
      'INSERT INTO users(name,email,password_hash) VALUES(?,?,?)',
      [name, email, await hashPassword(password)]
    );
  } catch (e) {
    if (e && e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'An account with this email already exists. Try logging in.'
      });
    }

    throw e;
  }

  const user = {
    id: info.insertId,
    name,
    email
  };

  if (req.body.subscribe === true) {
    const unsubscribeToken = crypto.randomBytes(32).toString('hex');

    await run(
      `INSERT INTO subscribers(
        user_id,email,status,consent_at,unsubscribe_token,source
      )
      VALUES(?,?,'subscribed',NOW(),?,'signup')
      ON DUPLICATE KEY UPDATE
        user_id=VALUES(user_id),
        status='subscribed',
        consent_at=NOW(),
        unsubscribed_at=NULL,
        unsubscribe_token=VALUES(unsubscribe_token)`,
      [user.id, email, unsubscribeToken]
    );
  }

  res.status(201).json({
    token: signUserToken(user),
    user: publicUser(user)
  });
}));

// --------------------------------------------------
// READER LOGIN
// --------------------------------------------------

r.post('/users/login', authLimit, h(async (req, res) => {
  const email = text(req.body.email, 120).toLowerCase();

  const u = await one(
    'SELECT id,name,email,password_hash,token_version FROM users WHERE email=?',
    [email]
  );

  if (!u || !(await checkPassword(req.body.password, u.password_hash))) {
    return res.status(401).json({
      error: 'Incorrect email or password'
    });
  }

  res.json({
    token: signUserToken(u),
    user: publicUser(u)
  });
}));

// --------------------------------------------------
// CURRENT READER
// --------------------------------------------------

r.get('/users/me', requireUser, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// --------------------------------------------------
// FORGOT PASSWORD
// --------------------------------------------------

r.post('/users/forgot-password', strict, h(async (req, res) => {
  const email = text(req.body.email, 120).toLowerCase();

  if (EMAIL.test(email)) {
    const user = await one(
      'SELECT id,email FROM users WHERE email=?',
      [email]
    );

    if (user) {
      const token = crypto.randomBytes(32).toString('hex');

      const hash = crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');

      await run(
        'UPDATE users SET reset_token_hash=?,reset_expires_at=DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id=?',
        [hash, user.id]
      );

      await sendPasswordReset(email, token);
    }
  }

  res.json({
    message: 'If an account exists for that email, password-reset instructions have been sent.'
  });
}));

// --------------------------------------------------
// RESET PASSWORD
// --------------------------------------------------

r.post('/users/reset-password', strict, h(async (req, res) => {
  const token = String(req.body.token || '');
  const password = String(req.body.password || '');

  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({
      error: 'Password must be 8 to 72 characters'
    });
  }

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({
      error: 'This reset link is invalid or has expired.'
    });
  }

  const hash = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  const user = await one(
    'SELECT id FROM users WHERE reset_token_hash=? AND reset_expires_at>NOW()',
    [hash]
  );

  if (!user) {
    return res.status(400).json({
      error: 'This reset link is invalid or has expired.'
    });
  }

  await run(
    'UPDATE users SET password_hash=?,reset_token_hash=NULL,reset_expires_at=NULL,token_version=token_version+1 WHERE id=?',
    [await hashPassword(password), user.id]
  );

  res.json({
    message: 'Password updated. You can now log in.'
  });
}));

// --------------------------------------------------
// NEWSLETTER UNSUBSCRIBE
// --------------------------------------------------

r.get('/unsubscribe', h(async (req, res) => {
  const token = String(req.query.token || '');

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).send('Invalid unsubscribe link.');
  }

  const subscriber = await one(
    "SELECT id,email FROM subscribers WHERE unsubscribe_token=? AND status='subscribed'",
    [token]
  );

  if (!subscriber) {
    return res.status(200).send(
      'This email address is already unsubscribed or the link is invalid.'
    );
  }

  await run(
    "UPDATE subscribers SET status='unsubscribed',unsubscribed_at=NOW() WHERE id=?",
    [subscriber.id]
  );

  await sendUnsubscribeConfirmation(subscriber.email).catch(err =>
    console.error('Unsubscribe confirmation email failed:', err.message)
  );

  res.send('You have successfully unsubscribed from AyushOnBrands Insights.');
}));

// RFC 8058 one-click unsubscribe endpoint.
r.post('/unsubscribe', h(async (req, res) => {
  const token = String(req.query.token || '');

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({
      error: 'Invalid unsubscribe link.'
    });
  }

  const subscriber = await one(
    "SELECT id,email FROM subscribers WHERE unsubscribe_token=? AND status='subscribed'",
    [token]
  );

  if (subscriber) {
    await run(
      "UPDATE subscribers SET status='unsubscribed',unsubscribed_at=NOW() WHERE id=?",
      [subscriber.id]
    );

    await sendUnsubscribeConfirmation(subscriber.email).catch(err =>
      console.error('Unsubscribe confirmation email failed:', err.message)
    );
  }

  res.status(200).send('Unsubscribed');
}));

// --------------------------------------------------
// ADMIN LOGIN
// --------------------------------------------------

r.post('/auth/login', strict, (req, res) => {
  const token = login(req.body.email, req.body.password);

  if (!token) {
    return res.status(401).json({
      error: 'Invalid credentials'
    });
  }

  res.json({ token });
});

export default r;