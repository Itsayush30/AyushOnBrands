// npm run db:test  -> checks the connection and prints row counts
import 'dotenv/config';
import { query, one, pool } from '../src/db.js';

try {
  const now = await one('SELECT NOW() AS now, DATABASE() AS db');
  console.log(`Connected to "${now.db}" at ${now.now}`);
  for (const t of ['articles', 'comments', 'messages']) {
    try { console.log(` ${t}:`, (await one(`SELECT COUNT(*) AS n FROM ${t}`)).n, 'rows'); }
    catch { console.log(` ${t}: missing (run npm run db:init)`); }
  }
} catch (e) {
  console.error('Connection failed:', e.code || e.message);
  process.exitCode = 1;
}
await pool.end();
