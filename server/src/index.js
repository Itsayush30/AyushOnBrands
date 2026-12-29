import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initDb, one } from './db.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import contributionRoutes from './routes/contributions.js';
import { startEmailQueue } from './emailQueue.js';

const app = express();
const PORT = process.env.PORT || 4000;
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com', 'https://unpkg.com'],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com', 'https://unpkg.com'],
      scriptSrc: ["'self'"]
    }
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(compression());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: '12mb' }));
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 200 }));

app.get('/api/health', async (_req, res) => {
  try { await one('SELECT 1 AS ok'); res.json({ ok: true, db: 'connected' }); }
  catch (e) { res.status(500).json({ ok: false, db: 'error', message: e.code || e.message }); }
});
app.use('/api', contributionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  let message = 'Server error. Please check the Node.js server logs.';
  if (err.code === 'ER_NO_SUCH_TABLE') message = 'A required database table is missing. Restart the server to run database initialization and ensure the database user has CREATE TABLE privileges.';
  else if (err.code === 'ER_ACCESS_DENIED_ERROR') message = 'The database rejected the connection or query. Check the MySQL user permissions and credentials.';
  else if (err.type === 'entity.too.large') message = 'The submission is too large. Please use smaller images and try again.';
  res.status(500).json({ error: message, code: err.code || err.type || undefined });
});

// No top-level await: Hostinger's lsnode.js loads this file with require(),
// which fails on ES modules that use top-level await.
app.listen(PORT, () => console.log(`API is Live!!`));

initDb()
  .then(async () => { console.log('MySQL connected, tables ready'); await startEmailQueue(); })
  .catch((e) => {
    console.error('\n❌ Could not connect to MySQL:', e.code || e.message);
    console.error('   Check the DB_* values in the hosting environment variables.\n');
  });