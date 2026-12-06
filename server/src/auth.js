import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const SECRET = process.env.JWT_SECRET || 'dev-secret';
const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin123', 10);

export function login(email, password) {
  const okEmail = email && email.toLowerCase() === (process.env.ADMIN_EMAIL || '').toLowerCase();
  if (!okEmail || !bcrypt.compareSync(String(password || ''), hash)) return null;
  return jwt.sign({ role: 'admin', email }, SECRET, { expiresIn: '7d' });
}

export function requireAdmin(req, res, next) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    const p = jwt.verify(t, SECRET);
    if (p.role !== 'admin') throw new Error();
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
}
