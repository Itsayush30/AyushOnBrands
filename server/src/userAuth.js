import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { one } from './db.js';

// Reader accounts (sign up / log in). Separate from the single admin login in auth.js:
// these tokens carry role "user", so they can never open /api/admin.
const SECRET = process.env.JWT_SECRET || 'dev-secret';

export const signUserToken = (u) => jwt.sign({ role: 'user', id: u.id, ver: Number(u.token_version || 0) }, SECRET, { expiresIn: '30d' });
export const hashPassword = (p) => bcrypt.hash(p, 10);
export const checkPassword = (p, hash) => bcrypt.compare(String(p || ''), hash);
export const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

/** Express middleware: needs a valid reader token, sets req.user. */
export async function requireUser(req, res, next) {
  try {
    const t = (req.headers.authorization || '').replace('Bearer ', '');
    let payload;
    try { payload = jwt.verify(t, SECRET); } catch { payload = null; }
    const user = payload && payload.role === 'user'
      ? await one('SELECT id,name,email,token_version FROM users WHERE id=?', [payload.id])
      : null;
    if (!user || Number(payload.ver || 0) !== Number(user.token_version || 0)) return res.status(401).json({ error: 'Please log in to continue' });
    req.user = user;
    next();
  } catch (e) { next(e); }
}
